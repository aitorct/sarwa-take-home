/** The leader displayed on one tile. A snapshot replaces its contents without a fade. */
export type Leader = Readonly<{ id: string; instant: boolean }>;
export type Leaders = Readonly<{ rise: Leader | undefined; fall: Leader | undefined }>;
/** Undefined while discovering the topic, null on a legacy peer. */
export type Ranking = Leaders | null | undefined;
