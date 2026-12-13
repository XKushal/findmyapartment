// Keep the historical error/result branches while using Mongoose's promise API.
async function queryResult(query) {
  try {
    return [null, await query];
  } catch (error) {
    return [error, undefined];
  }
}

// Express 4 does not forward rejected async handlers automatically.
function asyncHandler(handler) {
  return function (req, res, next) {
    return Promise.resolve()
      .then(() => handler(req, res, next))
      .catch(next);
  };
}

module.exports = { queryResult, asyncHandler };
