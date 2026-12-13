const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const localRequire = createRequire(path.join(process.cwd(), "package.json"));
const mongoose = localRequire("mongoose");
const app = localRequire("./app");
let server, base;
const databaseName = "security_test_" + randomUUID().replaceAll("-", "");
before(async () => {
  assert.ok(
    process.env.TEST_DATABASE_URL,
    "Set TEST_DATABASE_URL to a disposable MongoDB server",
  );
  await mongoose.connect(process.env.TEST_DATABASE_URL, {
    dbName: databaseName,
  });
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  if (mongoose.connection.readyState === 1)
    await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
function client() {
  const cookies = new Map();
  return async (method, url, values) => {
    const headers = {
      cookie: [...cookies].map(([k, v]) => k + "=" + v).join("; "),
    };
    if (values) headers["content-type"] = "application/x-www-form-urlencoded";
    const response = await fetch(base + url, {
      method,
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
      body: values ? new URLSearchParams(values) : undefined,
    });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0];
      const split = pair.indexOf("=");
      cookies.set(pair.slice(0, split), pair.slice(split + 1));
    }
    return {
      status: response.status,
      location: response.headers.get("location"),
      text: await response.text(),
    };
  };
}
test("patched database stack is installed", () => {
  assert.match(mongoose.version, /^9\./);
  const { version } = createRequire(localRequire.resolve("mongoose"))(
    "mongodb/package.json",
  );
  const [major, minor] = version.split(".").map(Number);
  assert.ok(major > 7 || (major === 7 && minor >= 8), version);
});

const version = Number(path.basename(process.cwd()).slice(1));
test("registration, session login, apartment/comment CRUD, and ownership", async () => {
  const owner = client(),
    stranger = client();
  const Apartment = localRequire("./models/apartments");
  const Comment = localRequire("./models/comment");
  if (version >= 6) {
    assert.equal(
      (
        await owner("POST", "/register", {
          username: "owner",
          password: "temporary-test-password",
        })
      ).status,
      302,
    );
    assert.equal(
      (
        await stranger("POST", "/register", {
          username: "stranger",
          password: "different-test-password",
        })
      ).status,
      302,
    );
    const User = localRequire("./models/user");
    assert.ok(await User.findOne({ username: "owner" }));
    assert.equal((await owner("GET", "/logout")).status, 302);
    assert.equal(
      (
        await owner("POST", "/login", {
          username: "owner",
          password: "wrong-password",
        })
      ).location,
      "/login",
    );
    assert.equal(
      (
        await owner("POST", "/login", {
          username: "owner",
          password: "temporary-test-password",
        })
      ).location,
      "/apartments",
    );
    // Duplicate registration stays a handled error, not an unhandled rejection.
    assert.ok(
      [200, 302].includes(
        (
          await client()("POST", "/register", {
            username: "owner",
            password: "duplicate-password",
          })
        ).status,
      ),
    );
  }
  assert.equal(
    (
      await owner("POST", "/apartments", {
        name: "Migration apartment",
        image: "https://example.com/image.png",
        description: "Database regression",
      })
    ).status,
    302,
  );
  let apartment = await Apartment.findOne({ name: "Migration apartment" });
  assert.ok(apartment);
  assert.equal((await owner("GET", "/apartments")).status, 200);
  assert.equal((await owner("GET", "/apartments/" + apartment.id)).status, 200);
  assert.equal(
    (
      await owner("POST", `/apartments/${apartment.id}/comments`, {
        "comment[text]": "Migration comment",
      })
    ).status,
    302,
  );
  apartment = await Apartment.findById(apartment.id).populate("comments");
  assert.equal(apartment.comments.length, 1);
  const comment = apartment.comments[0];
  assert.equal(comment.text, "Migration comment");
  if (version >= 10) {
    assert.equal(
      (
        await stranger("PUT", `/apartments/${apartment.id}`, {
          "apartments[name]": "forbidden",
        })
      ).status,
      302,
    );
    assert.equal(
      (await Apartment.findById(apartment.id)).name,
      "Migration apartment",
    );
    assert.equal(
      (
        await stranger(
          "DELETE",
          `/apartments/${apartment.id}/comments/${comment.id}`,
        )
      ).status,
      302,
    );
    assert.ok(await Comment.findById(comment.id));
    assert.equal(
      (
        await owner(
          "PUT",
          `/apartments/${apartment.id}/comments/${comment.id}`,
          { "comment[text]": "Updated comment" },
        )
      ).status,
      302,
    );
    assert.equal((await Comment.findById(comment.id)).text, "Updated comment");
    assert.equal(
      (
        await owner(
          "DELETE",
          `/apartments/${apartment.id}/comments/${comment.id}`,
        )
      ).status,
      302,
    );
    assert.equal(await Comment.findById(comment.id), null);
    assert.equal(
      (
        await owner("PUT", `/apartments/${apartment.id}`, {
          "apartments[name]": "Updated apartment",
        })
      ).status,
      302,
    );
    assert.equal(
      (await Apartment.findById(apartment.id)).name,
      "Updated apartment",
    );
    assert.equal(
      (await owner("DELETE", `/apartments/${apartment.id}`)).status,
      302,
    );
    assert.equal(await Apartment.findById(apartment.id), null);
  }
});
test(
  "v11 review writes, rating recalculation, and deletion",
  { skip: version !== 11 },
  async () => {
    const owner = client();
    await owner("POST", "/login", {
      username: "owner",
      password: "temporary-test-password",
    });
    await owner("POST", "/apartments", {
      name: "Review apartment",
      description: "Test",
    });
    const Apartment = localRequire("./models/apartments"),
      Review = localRequire("./models/review");
    const apartment = await Apartment.findOne({ name: "Review apartment" });
    assert.equal(
      (
        await owner("POST", `/apartments/${apartment.id}/review`, {
          "review[text]": "Great",
          "review[rating]": "5",
        })
      ).status,
      302,
    );
    let saved = await Apartment.findById(apartment.id).populate("review");
    assert.equal(saved.rating, 5);
    assert.equal(saved.review.length, 1);
    const id = saved.review[0].id;
    assert.equal(
      (await owner("GET", `/apartments/${apartment.id}/review`)).status,
      200,
    );
    assert.equal(
      (
        await owner("PUT", `/apartments/${apartment.id}/review/${id}`, {
          "review[text]": "Changed",
          "review[rating]": "3",
        })
      ).status,
      302,
    );
    assert.equal((await Apartment.findById(apartment.id)).rating, 3);
    assert.equal(
      (await owner("DELETE", `/apartments/${apartment.id}/review/${id}`))
        .status,
      302,
    );
    saved = await Apartment.findById(apartment.id);
    assert.equal(saved.rating, 0);
    assert.equal(saved.review.length, 0);
    assert.equal(await Review.findById(id), null);
  },
);

test("explicit seeding finishes all comment writes", async () => {
  await localRequire("./seeds")();
  const apartments = await localRequire("./models/apartments")
    .find()
    .populate("comments");
  assert.equal(apartments.length, 3);
  assert.ok(
    apartments.every((a) => a.comments.length === 1 && a.comments[0].text),
  );
});
