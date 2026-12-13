const { queryResult, asyncHandler } = require("../db-helpers");
var express = require("express");
var router = express.Router();
var Apartments = require("../models/apartments");
var middleware = require("../middleware");

//INDEX - show all apartments
router.get(
  "/",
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
router.post(
  "/",
  middleware.isLoggedIn,
  asyncHandler(async function (req, res) {
    var name = req.body.name;
    var image = req.body.image;
    var description = req.body.description;
    var author = {
      id: req.user._id,
      username: req.user.username,
    };
    var newApartment = {
      name: name,
      image: image,
      description: description,
      author: author,
    };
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
router.get("/new", middleware.isLoggedIn, function (req, res) {
  res.render("apartments/new");
});

//SHOW: Shows the detail info about one apartment
router.get(
  "/:id",
  asyncHandler(async function (req, res) {
    //find the apartment with provoded id
    {
      const [err, foundApt] = await queryResult(
        Apartments.findById(req.params.id).populate("comments").exec(),
      );

      if (err || !foundApt) {
        req.flash("error", "Apartment not found");
        res.redirect("back");
      } else {
        //render show templete with that apartment
        res.render("apartments/show", { apartments: foundApt });
      }
    }
  }),
);
//edit apartment route
router.get(
  "/:id/edit",
  middleware.checkAptOwner,
  asyncHandler(async function (req, res) {
    {
      const [err, foundApt] = await queryResult(
        Apartments.findById(req.params.id),
      );

      res.render("apartments/edit", { apartments: foundApt });
    }
  }),
);

//update apartments routes
router.put(
  "/:id",
  middleware.checkAptOwner,
  asyncHandler(async function (req, res) {
    {
      const [err, updatedApartment] = await queryResult(
        Apartments.findByIdAndUpdate(req.params.id, req.body.apartments),
      );

      if (err) {
        res.redirect("/apartments");
      } else {
        res.redirect("/apartments/" + req.params.id);
      }
    }
  }),
);

//destroy apartments routes
router.delete(
  "/:id",
  middleware.checkAptOwner,
  asyncHandler(async function (req, res) {
    {
      const [err] = await queryResult(
        Apartments.findByIdAndDelete(req.params.id),
      );

      if (err) {
        res.redirect("/apartments");
      } else {
        res.redirect("/apartments");
      }
    }
  }),
);

module.exports = router;
