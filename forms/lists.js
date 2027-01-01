/* The lists people can join, each from one site only. Anything not named here is refused.
   `says` is the sentence beside the tick box or button. It is stored with each sign-up as the record of what the person agreed to,
   so it must match the page word for word. Change both together.
   `tell` is our own address that hears when someone joins. Leave it out for no notice. */
const text = (max, need = false) => ({ max, need }), one = (of, need = false) => ({ of, need }), many = (of, need = false) => ({ of, need, many: true });
export const LISTS = {
  vitality: { site: 'https://vitality.atdao.org', title: 'the Vitality guest list', tell: 'vitality@atdao.org', says: 'Yes, email me Vitality updates. I can unsubscribe any time.',
    fields: { name: text(80, true), places: many(['Vitality Village, Chiang Mai', 'Vitality Hostel, Oaxaca'], true), stay: one(['A few nights', 'A few weeks', 'A season or longer', 'Live there'], true), alive: text(300), found: one(['Instagram', 'Facebook', 'A friend', 'Somewhere else'], true) } },
  newsletter: { site: 'https://links.atdao.org', title: 'The Mission Newsletter', says: 'By joining, you agree to get this newsletter by email. Unsubscribe any time.', fields: {} },
  stewardship: { site: 'https://stewardship.atdao.org', title: 'The Stewardship’s member list', says: 'Yes, email me news about The Stewardship and membership. I can leave any time.',
    fields: { name: text(80, true), place: text(120), care: text(200), more: text(1000) } },
  relics: { site: 'https://relics.atdao.org', title: 'the Ascension Relics list', says: 'Yes, email me about the Ascension Relics. I can unsubscribe any time.',
    fields: { name: text(80), pieces: many(['Neural Cathedral', 'The Steward’s Mirror', 'Threshold Gate', 'Cosmic Seed']) } }
};
export const LIMITS = { body: 6000, perNet: 20, perDay: 500 };   // sign-ups from one network, and for all lists together, in one day
