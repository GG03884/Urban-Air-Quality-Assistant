export const MEMBER_OPTIONS = [
  { id: 'children', label: 'Young children', icon: 'Baby' },
  { id: 'seniors', label: 'Seniors 60+', icon: 'Glasses' },
  { id: 'asthma', label: 'Asthma / sensitive lungs', icon: 'HeartPulse' },
  { id: 'runner', label: 'Outdoor runner', icon: 'Footprints' },
  { id: 'adults', label: 'Healthy adults', icon: 'Users' },
];

export const SETUP_OPTIONS = [
  { id: 'purifier', label: 'We have an air purifier', icon: 'AirVent', group: 'air' },
  { id: 'budget', label: 'No purifier (budget hacks)', icon: 'PiggyBank', group: 'air' },
  { id: 'gasStove', label: 'Gas stove', icon: 'CookingPot' },
  { id: 'car', label: 'Car commute', icon: 'Car', group: 'commute' },
  { id: 'transit', label: 'Public transit / walk', icon: 'Bus', group: 'commute' },
];

// Who we tailor the headline to, most vulnerable first.
const PRIORITY = ['asthma', 'children', 'seniors', 'runner', 'adults'];

const FRIENDLY = {
  asthma: 'sensitive lungs',
  children: 'the little ones',
  seniors: 'older family members',
  runner: 'your runner',
  adults: 'everyone',
};

export function mostVulnerable(members = []) {
  return PRIORITY.find((p) => members.includes(p)) ?? 'adults';
}

export function friendlyMember(id) {
  return FRIENDLY[id] ?? 'everyone';
}

export function describeHousehold(household) {
  const m = household.members.map((id) => MEMBER_OPTIONS.find((o) => o.id === id)?.label).filter(Boolean);
  const s = household.setup.map((id) => SETUP_OPTIONS.find((o) => o.id === id)?.label).filter(Boolean);
  return { members: m, setup: s };
}
