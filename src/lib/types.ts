export type Phase = "before" | "live" | "after";
export type Kind = "wish" | "letter" | "gift";
export type SceneName = "cake" | "bouquet" | "giftbox" | "fireworks" | "star" | "hearts" | "trophy" | "crown" | "teddy" | "universe" | "confetti" | "card" | "vinyl" | "birthstone" | "watch" | "sunrise";
export type Rarity = "everyday" | "rare" | "legendary" | "oneday";
export type Finish = "gold" | "silver" | "rose" | "black" | "cherry" | "blue" | "butter";
/** What makes one copy of a gift its own. */
export type Given = { serial: number | null; finish: Finish | null; engraving: string | null; date: string };
export type Paper = "frosting" | "midnight" | "notebook" | "postcard";
export type PersonCard = { username: string; name: string; date: string; phase: Phase };
export type Gift = { id: string; slug: string; name: string; description: string; scene: SceneName; thumbnail: string | null; category?: string; price: number; rarity: Rarity; edition: number | null; made?: number | null; drop: string | null; finishes?: Finish[]; engravable?: boolean; state?: "open" | "gone"; given?: Given };
export type PublicItem = { kind: Kind; id: string; from: string | null; message: string | null; to: string | null; paper: Paper | null; gift: Gift | null };
export type BirthdayPage = PersonCard & { id: string; opens_at: string; closes_at: string; is_owner: boolean; page_public: boolean; instagram: string | null; gift_requests: boolean; items: PublicItem[] };
export type SharedItem = PublicItem & { recipient: string; username: string; date: string };
export type MyItem = { kind: Kind; id: string; sender_name: string | null; is_anonymous: boolean; message: string | null; addressed_to: string | null; paper: Paper | null; visibility: "private" | "public"; owner_hidden: boolean; created_at: string; gift: Gift | null };
export type WishBack = PersonCard & { days: number; sent: Kind[]; wished_back: boolean };
export type Preferences = { page_public: boolean; discoverable: boolean; featured_opt_in: boolean; wishback_visible: boolean; gift_requests_enabled: boolean; instagram_username: string | null; instagram_reveal: boolean; instagram_keep_visible: boolean; promo_opt_in: boolean };
export type Overview = { username: string; name: string; birth_date: string; date: string; opens_at: string; closes_at: string; phase: Phase; adult: boolean; counts: Record<Kind, number>; preferences: Preferences };
export type GiftRequest = { id: string; name: string; reason: string | null; status: "pending" | "approved" | "rejected" | "revoked"; contact: string | null; created_at: string };
export type Settings = { registration_enabled: boolean; guest_submissions_enabled: boolean; gift_submissions_enabled: boolean; discovery_enabled: boolean; featured_enabled: boolean; instagram_workflow_enabled: boolean; maintenance_mode: boolean; hold_all_for_review: boolean; surprise_enabled: boolean; minimum_age: number; submissions_per_hour: number; per_recipient_limit: number; blocked_terms: string[]; today: string; now: string };
export type HomeData = { today: string; next_drop: string | null; featured: PersonCard[]; people: number; sent: number };
export type Templates = { wishes: { id: number; label: string; body: string }[]; letters: { id: number; category: string; title: string; body: string }[] };
export type Viewer = { id: string; username: string; name: string; status: "active" | "suspended"; is_admin: boolean; is_test?: boolean };
export type FormState = { ok: boolean; message?: string; fields?: Record<string, string>; data?: Record<string, string> } | null;
/** One purchase: created (not paid), paid (money in, gift still to come) or delivered. */
export type OrderState = { ok: boolean; ref: string; status: "created" | "paid" | "delivered"; name: string | null; gift: string; amount: number; serial: number | null; held: boolean; reported: boolean };
export type CollectionScore = { friends: number; winner: string | null; decided: boolean };
