// The address of an artist's profile. It ends in "/" on purpose: the build
// writes each artist's link-preview page to performer/<id>/index.html
// (scripts/seo-files.mjs), and the host only serves that file for the
// address with the final "/". Without it, WhatsApp & co. get the general
// SunăBine preview. The website itself works either way.
export const profilePath = (id) => `/performer/${id}/`
