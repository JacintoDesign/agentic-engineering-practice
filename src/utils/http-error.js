/**
 * Creates an Error carrying an HTTP status code, for services to throw and
 * the error handler to turn into a response.
 *
 * @param {number} status - HTTP status code to respond with (e.g. 400, 404, 409).
 * @param {string} message - Error message sent to the client.
 * @returns {Error & { status: number }} The error, with `status` set.
 */
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

module.exports = { httpError };
