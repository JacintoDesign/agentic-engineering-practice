/**
 * Checks whether a value looks like an email address: one `@` with no
 * whitespace, and a dot in the domain part.
 *
 * @param {string} email - The value to check.
 * @returns {boolean} `true` if the value has a valid email shape, otherwise `false`.
 */
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Checks whether a value is a string containing at least one
 * non-whitespace character.
 *
 * @param {*} val - The value to check.
 * @returns {boolean} `true` if the value is a non-blank string, otherwise `false`.
 */
function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

module.exports = { validateEmail, isNonEmptyString };
