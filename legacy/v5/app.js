const { queryResult, asyncHandler } = require("./db-helpers");
var express = require("express");
var app = express();
var bodyParser = require("body-parser");
var mongoose = require("mongoose");
var Apartments = require("./models/apartments");
var seedDB = require("./seeds");
var Comment = require("./models/comment");
// var User  = require("./models/user");
// The connection is opened before listening below.

app.use(bodyParser.urlencoded({ extended: true }));
app.set("view engine", "ejs");
app.use(express.static(__dirname + "/public"));
// Run seeds explicitly; starting the server must not erase existing data.

app.get("/", function (req, res) {
  res.render("landing");
});

//INDEX - show all apartments
app.get(
  "/apartments",
  asyncHandler(async function (req, res) {
    // Get all apartments from DB
    {
      const [err, allApartments] = await queryResult(Apartments.find({}));

      if (err) {
        console.log("Error Detected");
        console.log(err);
      } else {
        res.render("apartments/index", { apartments: allApartments });
      }
    }
  }),
);

//CREATE:Add new Apartments to DB
app.post(
  "/apartments",
  asyncHandler(async function (req, res) {
    var name = req.body.name;
    var image = req.body.image;
    var description = req.body.description;
    var newApartment = { name: name, image: image, description: description };
    //apartments.push(newApartment);
    //create a new apartment and save to DB
    {
      const [err, newApt] = await queryResult(Apartments.create(newApartment));

      if (err) {
        console.log("Error.");
        console.log(err);
      } else {
        //redirect back to apartments
        res.redirect("/apartments");
      }
    }
  }),
);

//NEW: show form to create new apartments
app.get("/apartments/new", function (req, res) {
  res.render("apartments/new");
});

//SHOW: Shows the detail info about one apartment
app.get(
  "/apartments/:id",
  asyncHandler(async function (req, res) {
    //find the apartment with provoded id
    {
      const [err, foundApt] = await queryResult(
        Apartments.findById(req.params.id).populate("comments").exec(),
      );

      if (err) {
        console.log("error detected.");
        console.log(err);
      } else {
        //render show templete with that apartment
        res.render("apartments/show", { apartments: foundApt });
      }
    }
  }),
);

//=================
//comments routes
//=================
app.get(
  "/apartments/:id/comments/new",
  asyncHandler(async function (req, res) {
    //find apartment by id
    {
      const [err, apartment] = await queryResult(
        Apartments.findById(req.params.id),
      );

      if (err) {
        console.log(err);
      } else {
        res.render("comments/new", { apartment: apartment });
      }
    }
  }),
);

app.post(
  "/apartments/:id/comments",
  asyncHandler(async function (req, res) {
    //look apartment by id
    {
      const [err, apartment] = await queryResult(
        Apartments.findById(req.params.id),
      );

      if (err) {
        console.log(err);
        res.redirect("/apartments");
      } else {
        {
          const [err, comment] = await queryResult(
            Comment.create(req.body.comment),
          );

          if (err) {
            console.log(err);
          } else {
            apartment.comments.push(comment);
            await apartment.save();
            res.redirect("/apartments/" + apartment._id);
          }
        }
      }
    }
  }),
);

if (require.main === module) {
  mongoose
    .connect(process.env.DATABASEURL || "mongodb://127.0.0.1:27017/Apts_4")
    .then(() =>
      app.listen(process.env.PORT || 3000, process.env.IP, () => {
        console.log("Server has started.");
      }),
    )
    .catch(() => {
      console.error("Database connection failed; server was not started.");
      process.exitCode = 1;
    });
}

module.exports = app;
