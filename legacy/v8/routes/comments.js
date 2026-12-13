const { queryResult, asyncHandler } = require("../db-helpers");
var express = require("express");
var router = express.Router({ mergeParams: true });
var Apartments = require("../models/apartments");
var Comment = require("../models/comment");
//comments new
router.get(
  "/new",
  isLoggedIn,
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

//comments create
router.post(
  "/",
  isLoggedIn,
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
            //add username and if to comment and save
            comment.author.id = req.user._id;
            comment.author.username = req.user.username;
            await comment.save();
            apartment.comments.push(comment);
            await apartment.save();
            res.redirect("/apartments/" + apartment._id);
          }
        }
      }
    }
  }),
);

//middleware
function isLoggedIn(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect("/login");
}
module.exports = router;
