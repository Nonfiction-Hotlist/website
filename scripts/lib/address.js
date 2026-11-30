// Where the website is served (the list site picks it up with the menu).
// FORMS is the web app URL of drive-kit/forms.gs (the contact and newsletter forms send there). Empty
// means the forms show as not connected yet.
module.exports = {
  PUBLIC: "https://nonfictionhotlist.com",
  FORMS: process.env.FORMS_URL || "https://script.google.com/macros/s/AKfycbyxYfOaNFMmdlyL2j0FwPGMlDve4YAYJhnXJPc6-BLJH5ohr07osbdQrtGdoBMx7PXO/exec"
};
