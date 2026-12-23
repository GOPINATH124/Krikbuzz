import { TEAMS } from './teams.js';

const ROLES = [
  'batter',
  'batter',
  'batter',
  'keeper',
  'all-rounder',
  'all-rounder',
  'batter',
  'bowler',
  'bowler',
  'bowler',
  'bowler',
];

export const SQUADS = Object.fromEntries(
  TEAMS.map((team) => [
    team.code,
    ROLES.map((role, idx) => ({
      name: `${team.code} Player ${idx + 1}`,
      role,
    })),
  ])
);
