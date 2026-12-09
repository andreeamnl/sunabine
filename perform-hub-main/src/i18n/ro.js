// Romanian texts that need a named key: counts, whose noun changes with the
// number. Everything else is written in Romanian directly in the components.
//
// "{{count, number}}" writes 5000 as "5.000" (and "5 000" in Russian).
//
// Forms (chosen by the browser's plural rules for Romanian):
//   _zero  0 (optional)
//   _one   1
//   _few   2–19, and numbers ending in 01–19 (101, 119…)
//   _other 20 and up, which take "de" ("20 de artiști")
export default {
  "count.artists_one": "{{count, number}} artist",
  "count.artists_few": "{{count, number}} artiști",
  "count.artists_other": "{{count, number}} de artiști",

  // "5 artiști liberi pe 20 decembrie 2026"
  "count.artistsFreeOn_one": "{{count, number}} artist liber pe {{date}}",
  "count.artistsFreeOn_few": "{{count, number}} artiști liberi pe {{date}}",
  "count.artistsFreeOn_other": "{{count, number}} de artiști liberi pe {{date}}",

  // A band's size: "4 membri", "20 de membri"
  "count.members_one": "{{count}} membru",
  "count.members_few": "{{count}} membri",
  "count.members_other": "{{count}} de membri",

  // The bell's label for screen readers: "Notificări: 3 noi"
  "count.unreadNotifications_zero": "Notificări",
  "count.unreadNotifications_one": "Notificări: 1 nouă",
  "count.unreadNotifications_few": "Notificări: {{count}} noi",
  "count.unreadNotifications_other": "Notificări: {{count}} noi",

  "count.freeDates_zero": "Nicio dată liberă",
  "count.freeDates_one": "1 dată liberă",
  "count.freeDates_few": "{{count}} date libere",
  "count.freeDates_other": "{{count}} de date libere",
}
