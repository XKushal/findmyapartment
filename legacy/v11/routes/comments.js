const { queryResult, asyncHandler } = require("../db-helpers");
var express = require("express");
var router = express.Router({ mergeParams: true });
var Apartments = require("../models/apartments");
var Comment = require("../models/comment");
var middleware = require("../middleware");

//comments new
router.get(
  "/new",
  middleware.isLoggedIn,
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
  middleware.isLoggedIn,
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
            req.flash("error", "Something went wrong");
            console.log(err);
          } else {
            //add username and if to comment and save
            comment.author.id = req.user._id;
            comment.author.username = req.user.username;
            await comment.save();
            apartment.comments.push(comment);
            await apartment.save();
            // console.log(comment);
            req.flash("success", "successfully added comments");
            res.redirect("/apartments/" + apartment._id);
          }
        }
      }
    }
  }),
);

//edit route
router.get(
  "/:comment_id/edit",
  middleware.checkCommentOwner,
  asyncHandler(async function (req, res) {
    {
      const [err, foundApt] = await queryResult(
        Apartments.findById(req.params.id),
      );

      if (err || !foundApt) {
        req.flash("error", "Apartment not found");
        return res.redirect("back");
      }
      {
        const [err, foundComment] = await queryResult(
          Comment.findById(req.params.comment_id),
        );

        if (err) {
          res.redirect("back");
        } else {
          res.render("comments/edit", {
            apartment_id: req.params.id,
            comment: foundComment,
          });
        }
      }
    }
  }),
);

//comment update
router.put(
  "/:comment_id",
  middleware.checkCommentOwner,
  asyncHandler(async function (req, res) {
    {
      const [err, updatedComment] = await queryResult(
        Comment.findByIdAndUpdate(req.params.comment_id, req.body.comment),
      );

      if (err) {
        res.redirect("back");
      } else {
        res.redirect("/apartments/" + req.params.id);
      }
    }
  }),
);

//comments destroy routes
router.delete(
  "/:comment_id",
  middleware.checkCommentOwner,
  asyncHandler(async function (req, res) {
    {
      const [err] = await queryResult(
        Comment.findByIdAndDelete(req.params.comment_id),
      );

      if (err) {
        res.redirect("back");
      } else {
        req.flash("success", "Comment deleted");
        res.redirect("/apartments/" + req.params.id); //show page
      }
    }
  }),
);

module.exports = router;
