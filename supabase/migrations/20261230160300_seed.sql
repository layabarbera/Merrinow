-- Reference data only. No people, wishes or activity are ever seeded.
insert into public.reserved_usernames (username)
select unnest(string_to_array('admin,administrator,root,system,support,help,merrinow,365days,official,staff,team,moderator,mod,security,abuse,contact,legal,privacy,terms,api,app,www,mail,login,logout,register,signup,signin,dashboard,settings,calendar,today,search,birthday,birthdays,wish,wishes,letter,letters,gift,gifts,null,undefined,anonymous,guest,everyone,instagram,supabase', ','));

insert into public.gift_categories (name, display_order) values ('Party', 1), ('Sweet', 2), ('Legend', 3), ('Cosmic', 4), ('Collectibles', 5);

insert into public.gift_catalog (slug, name, description, category_id, scene, display_order)
select v.slug, v.name, v.description, c.id, v.scene, v.ord from (values
  ('birthday-cake', 'Triple-decker cake', 'Three wobbly tiers. The candles light one by one.', 'Party', 'cake', 1),
  ('flower-bouquet', 'Bouquet that blooms', 'Every flower opens the moment they do.', 'Sweet', 'bouquet', 2),
  ('magic-gift-box', 'Magic gift box', 'The lid pops and light pours out.', 'Party', 'giftbox', 3),
  ('fireworks', 'Pocket fireworks', 'A full night sky, no neighbours harmed.', 'Party', 'fireworks', 4),
  ('shooting-star', 'Shooting star', 'One wish, travelling very fast.', 'Cosmic', 'star', 5),
  ('floating-hearts', 'Floating hearts', 'A whole drift of them, rising slowly.', 'Sweet', 'hearts', 6),
  ('friendship-trophy', 'Friendship trophy', 'First place in being your person.', 'Legend', 'trophy', 7),
  ('golden-crown', 'Birthday crown', 'Main character for the day. It is official.', 'Legend', 'crown', 8),
  ('teddy-bear', 'Virtual teddy bear', 'Waves hello. Gives excellent hugs.', 'Sweet', 'teddy', 9),
  ('birthday-universe', 'Birthday universe', 'A tiny solar system that orbits them.', 'Cosmic', 'universe', 10),
  ('surprise-confetti', 'Surprise confetti', 'Zero warning. Maximum mess.', 'Party', 'confetti', 11),
  ('birthday-card', 'Pop-up birthday card', 'Opens up with your message inside.', 'Sweet', 'card', 12)
) as v(slug, name, description, category, scene, ord) join public.gift_categories c on c.name = v.category;

-- Numbered collectibles. Friends can give the same one many times.
insert into public.gift_catalog (slug, name, description, category_id, scene, display_order, rarity, edition_size, drop_date, finishes, engravable)
select v.slug, v.name, v.description, c.id, v.scene, v.ord, v.rarity, v.size, v.day, v.finishes, true from (values
  ('first-light', 'First Light', 'The first sunrise of 2027, kept in glass. Only for people born on 1 January, only on 1 January.', 'sunrise', 13, 'oneday', null::int, date '2027-01-01', array['gold', 'silver', 'rose']),
  ('midnight-watch', 'The Midnight Watch', 'Stopped at the minute their day began. 1,000 were made for the whole year.', 'watch', 14, 'legendary', 1000, null, array['gold', 'silver', 'rose']),
  ('birthstone', 'Birthstone', 'The gem of their month, cut and set in a velvet box.', 'birthstone', 15, 'rare', null, null, array['gold', 'silver', 'rose']),
  ('side-you', 'Side You', 'A record pressed once, for one person. The label carries your words.', 'vinyl', 16, 'rare', null, null, array['black', 'cherry', 'blue', 'butter'])
) as v(slug, name, description, scene, ord, rarity, size, day, finishes) join public.gift_categories c on c.name = 'Collectibles';

insert into public.wish_templates (label, body, display_order) values
  ('Classic', 'Happy birthday! I hope today is as good as you make everyone else feel.', 1),
  ('Main character', 'Happy birthday to the main character. The rest of us are lucky to be in the show.', 2),
  ('Low effort, high love', 'hbd. I typed this with my whole heart.', 3),
  ('Cake first', 'Happy birthday! Eat the cake before the photos. You have my full support.', 4),
  ('Proud of you', 'Another year of you figuring it out, and doing it well. Happy birthday. I am proud of you.', 5),
  ('Old jokes', 'Happy birthday! You are not older, you are a limited edition with more history.', 6),
  ('From far away', 'Happy birthday from too many kilometres away. Save me a slice.', 7),
  ('Big year', 'Happy birthday! May this be the year the group chat plans actually happen.', 8);

insert into public.letter_templates (category, title, body, display_order) values
  ('Best friend', 'To my person', E'I tried to think of a favourite memory of us and got stuck, because there are too many.\n\nThank you for picking up at odd hours, for laughing at the bad jokes, and for telling me the truth when I did not want it.\n\nHappy birthday. I would choose you again in every version of this life.', 1),
  ('Family', 'Home is you', E'Some people feel like home, and you have always been that for me.\n\nI do not say it enough, so I am using your birthday as an excuse: I notice everything you do for us, and I am grateful for all of it.\n\nHappy birthday, with all my love.', 2),
  ('Romantic', 'Every ordinary day', E'My favourite thing about loving you is the ordinary part. The errands, the shared snacks, the way you say my name when you are half asleep.\n\nToday the world gets to celebrate you. I get to do it every day.\n\nHappy birthday, my love.', 3),
  ('Funny', 'A formal notice', E'This letter confirms that you have successfully completed another trip around the sun.\n\nYour performance was reviewed. Snacks: excellent. Replying to messages: needs work. Being iconic: exceeds expectations.\n\nYour contract has been renewed. Happy birthday.', 4),
  ('Heartfelt', 'What I see in you', E'I want you to know how you look from here.\n\nYou are kinder than you give yourself credit for. You make rooms easier to be in. You keep going, even in the weeks nobody claps for.\n\nHappy birthday. I am so glad you exist.', 5),
  ('Short and sweet', 'Just this', E'You make life better.\n\nThat is the whole letter.\n\nHappy birthday.', 6),
  ('Motivational', 'The year ahead', E'Think about who you were a year ago, and how much that person did not know they could handle.\n\nYou handled it. Whatever this next year asks for, you already have most of it in you.\n\nHappy birthday. Go get the thing you keep thinking about.', 7),
  ('Long-distance friendship', 'Same sky', E'We are in different places, and I still tell you things in my head all day.\n\nDistance has not made us less. It has just made our calls longer and our reunions louder.\n\nHappy birthday from over here. The next one, in person.', 8);

-- The trophy and crown are everyday gifts, but each can carry a name.
update public.gift_catalog set engravable = true, finishes = array['gold', 'silver', 'rose'] where slug in ('friendship-trophy', 'golden-crown');
