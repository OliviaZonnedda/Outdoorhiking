export type TrackCategory = "short" | "medium" | "long";

export type Track = {
	id: string;
	name: string;
	description: string | null;
	duration_min: number;
	distance: TrackCategory;
	image_url: string | null;
};

/** Exactly the columns the routes page reads from Supabase. */
export const TRACK_COLUMNS =
	"id, name, description, duration_min, distance, image_url";
