export const SORTING_OPTIONS = [
  {
    value: 'lastLaunchTime',
    label: 'LastLaunchSort'
  },
  {
    value: 'percent',
    label: 'GamesSortCompletion'
  },
  {
    value: 'allAchCount',
    label: 'GamesSortTotalAchievements'
  },
  {
    value: 'unlockedCount',
    label: 'GamesSortUnlockedAchievements'
  },
  {
    value: 'notUnlockedCount',
    label: 'GamesSortLockedAchievements'
  },
  {
    value: 'playtime',
    label: 'PlayTimeSort'
  }
];

export const TIME_FILTER_OPTIONS = ['1000', '500', '100', '50', '20', '2'];

export const COMPLETION_FILTER_OPTIONS = [
  'percent99-100',
  'percent90-99',
  'percent80-90',
  'percent70-80',
  'percent60-70',
  'percent50-60',
  'percent40-50',
  'percent30-40',
  'percent20-30',
  'percent10-20',
  'percent0-10'
];

const STATS_COMPLETION_BUCKETS = ['0-9', '10-19', '20-29', '30-39', '40-49', '50-59', '60-69', '70-79', '80-89', '90-99', '100'] as const;

export const parseCompletionBucket = (value: string | null) =>
  STATS_COMPLETION_BUCKETS.find(bucket => bucket === value);

export const formatCompletionBucket = (bucket: string) => `${bucket.replace('-', '–')}%`;
