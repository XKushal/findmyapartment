const { queryResult, asyncHandler } = require("../db-helpers");
var Apartments = require("../models/apartments");
var Comment = require("../models/comment");
//all middleware goes here
var middlewareObject = {};
middlewareObject.checkAptOwner = asyncHandler(async function (req, res, next) {
  if (req.isAuthenticated()) {
    {
      const [err, foundApt] = await queryResult(
        Apartments.findById(req.params.id),
      );

      if (err || !foundApt) {
        res.redirect("back");
      } else {
        if (foundApt.author.id?.equals(req.user._id)) {
          next();
        } else {
          res.redirect("back");
        }
      }
    }
  } else {
    res.redirect("back"); //previous page
  }
});

middlewareObject.checkCommentOwner = asyncHandler(
  async function (req, res, next) {
    if (req.isAuthenticated()) {
      //is user logged in?
      {
        const [err, foundComment] = await queryResult(
          Comment.findById(req.params.comment_id),
        );

        if (err || !foundComment) {
          res.redirect("back");
        } else {
          //does user own the comment?
          if (foundComment.author.id?.equals(req.user._id)) {
            next();
          } else {
            res.redirect("back"); //if not logged in go back where you come from or log in
          }
        }
      }
    } else {
      res.redirect("back"); //previous page
    }
  },
);

middlewareObject.isLoggedIn = function (req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.redirect("/login");
};

module.exports = middlewareObject;
