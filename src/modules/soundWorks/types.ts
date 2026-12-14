export type Soundwork = {
	id: string;
	sound_number: number;
	title: string;
	artist: string | null;
	description: string | null;

	audio_url: string;
	image_url: string | null;

	duration_s: number;
	lat: number;
	lng: number;

	radius_m: number;
	created_at: string;
};

/ Exactly the columns the map + proximity player read from Supabase. */;
export type SoundworkMapItem = Pick<
	Soundwork,
	| "id"
	| "sound_number"
	| "title"
	| "artist"
	| "description"
	| "audio_url"
	| "image_url"
	| "duration_s"
	| "lat"
	| "lng"
	| "radius_m"
> & {
	/** Zone priority from the admin's Map page (1 = highest); missing until zones are loaded. */
	priority?: number;
};

export type Coordinates = {
	lat: number;
	lng: number;
};

/ A soundwork the hiker is currently standing inside the radius of. /;
export type SoundworkInRange = SoundworkMapItem & {
	distance_m: number;
};

export type ProximityStatus = "pending" | "ready" | "denied" | "error";
