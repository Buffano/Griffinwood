/* Griffinwood Village - js/journal.js (v5)
 * The Curiosity Journal: a leather-bound book of every Easter egg in the village, plus a Bestiary.
 *   GW.Journal.install({ eggs, isFound(id), onOpen, onClose, onResetEggs, onResetBestiary })  adds the book button to the HUD
 *     v12: 32 eggs (4 on Brinehaven Isle: watchful-lamp, speak-friend-door, splashy-carp, ruin-hum-stone), 22 creatures in 7 groups (new group
 *     "Brinehaven": tide-crab, selkie-seal, ruin-wisp). v11: 28 eggs, 19 creatures in 6 groups. Two separate buttons with an inline "Are you sure?" step: "Reset Easter eggs" (clears
 *     griffinwood-eggs-v1, then calls opts.onResetEggs() so the lead can reload its found set) and "Reset Bestiary" (clears
 *     griffinwood-bestiary-v1, then opts.onResetBestiary() if given). Neither ever touches griffinwood-keeper-v1: the gold Keeper page
 *     (GW.Festival.certificateHTML() + "Watch the festival again") stays while that key says {earned:true}.
 *   GW.Journal.reset('eggs'|'beasts')  same as the buttons without the confirm step; GW.Journal.isKeeper()
 *   GW.Journal.refresh()            re-read found state (call after an egg is collected)
 *   GW.Journal.sighted(id)          record a Bestiary creature as seen (persisted; shows the new! badge)
 *   GW.Journal.open(page?) / close() / toggle() / isOpen()
 * Found eggs show their title, a pixel icon and the full label from `eggs`; missing ones show "???"
 * and an original two-line riddle (no positions, no area names). Plain DOM + CSS, no Phaser.
 * All icons are original 16x16 pixel maps rendered as inline SVG.
 */
(function () {
  'use strict';
  var GW = window.GW = window.GW || {};
  var KEEPER_KEY = 'griffinwood-keeper-v1', EGG_KEY = 'griffinwood-eggs-v1', SEEN_KEY = 'griffinwood-journal-seen-v1', SIGHT_KEY = 'griffinwood-bestiary-v1', PER_PAGE = 4;

  // ------------------------------------------------------------------ journal data (titles + riddles)
  var DATA = {
    'triforce-stone': { t: 'The Golden Triangle', r: ['Courage, wisdom, power: three made one,', 'a golden shape set into the stone.'] },
    'pokeball-garden': { t: 'The Garden Ball', r: ['Red on the top and white below,', 'it naps where the flowers grow.'] },
    'hogwarts-sign': { t: 'The Odd Platform Sign', r: ['Not nine, not ten, but in between:', 'a faded sign for a train unseen.'] },
    'ring-inscription': { t: 'The Runed Gate', r: ['On iron bars the elves once wrote', 'one little ring’s enormous boast.'] },
    'koi-secret': { t: 'The Friendly Koi', r: ['Stare at the fish until one, at last,', 'waves a fin back as you walk past.'] },
    'slime-hop': { t: 'The Hopping Slime', r: ['A wobbly drop of jelly-goo', 'goes boing in circles. Boing at you?'] },
    'sword-in-stone': { t: 'The Sunken Sword', r: ['This sword chose water over stone:', 'a soggy throne for kings unknown.'] },
    'owl-post': { t: 'The Owl Post', r: ['A feathered postman, letter in beak,', 'perches where lamplight glows. Take a peek.'] },
    'bard-tune': { t: 'The Harp Rune', r: ['A rune drawn in the shape of a harp:', 'touch it, and four notes ring out sharp.'] },
    'ghost-lantern': { t: 'The Ghost Lantern', r: ['A lantern with no hand to hold it', 'drifts about. Who could control it?'] },
    'chocobo-spot': { t: 'The Giant Footprints', r: ['Three-toed tracks, too big for a hen,', 'march into the leaves. Kweh! Again?'] },
    'dragon-scale': { t: 'The Dragon Scale', r: ['A dragon passed and shed a scale:', 'by moonlight bright, by daylight pale.'] },
    'red-potion': { t: 'The Red Potion', r: ['One sip mends a single heart, no more.', 'It waits up high, past a brewer’s door.'] },
    'everyflavour-beans': { t: 'Every-Flavour Beans', r: ['Sweet or sprout or earwax: who can tell?', 'A box waits indoors where tinctures sell.'] },
    'blue-ocarina': { t: 'The Blue Ocarina', r: ['Egg-shaped, blue, with holes to play,', 'it rests above a family’s hearth today.'] },
    'talking-hat': { t: 'The Mumbling Hat', r: ['Patched and pointed, it slumps on a stool;', 'poke it, and it mumbles about school.'] },
    'winged-golden-ball': { t: 'The Winged Golden Ball', r: ['Amber and tiny, on soft moth wings,', 'it darts round the rafters. Catch the thing!'] },
    'cursed-tome': { t: 'The Snapping Tome', r: ['Past the great hall, where the old books keep,', 'one wears a chain, and it bites if you peep.'] },
    'glowing-shard': { t: 'The Glowing Shard', r: ['Deeper inside, past the hall\u2019s far door,', 'a violet spark floats under glass. Want more?'] },
    'another-castle-note': { t: 'A Note for the Hero', r: ['Through the tallest doors, where crowns hold court,', 'a sealed note says your quest falls short.'] },
    'suspicious-cake': { t: 'The Suspicious Cake', r: ['Past the grandest gate, a feast is laid;', 'one cake swears it\u2019s real. Be afraid.'] },
    'mushroom-stew': { t: 'The Warning Pot', r: ['Where bubbling suppers are stirred all day,', 'a pot comes with a note. Heed it? (Nay.)'] },
    'bottled-message': { t: 'The Bottled Message', r: ['Where the southern planks meet lapping tide,', 'a stoppered glass has words inside.'] },
    'acceptance-letters': { t: 'The Unanswered Letters', r: ['High where the feathered couriers sleep,', 'one name fills the rack in a wax-sealed heap.'] },
    'angry-hen': { t: 'The Hen Among Owls', r: ['Among the hooters broods one cross hen.', 'A sign says do not. (You will. Again.)'] },
    'big-sleepy-plush': { t: 'The Big Sleepy Moon-Owl', r: ['So round, so huge, it blocks the way;', 'it naps in a child’s room all day.'] },
    'retired-adventurer': { t: 'The Retired Adventurer', r: ['Down the stairs, one cell stands bare:', 'a sign says \u201cgone fishing,\u201d a brace hangs there.'] },
    'dangerous-turnip': { t: 'The Dangerous Offer', r: ['A hooded old soul by a flickering flame', 'offers a blade, for danger\u2019s his game.'] },
    'watchful-lamp': { t: 'The Watchful Lamp', r: ['Over the water a tower keeps one eye awake:', 'it is only a lamp. (Its stare is no mistake.)'] },
    'speak-friend-door': { t: 'The Friendly Password', r: ['Not quite day and not yet night,', 'when the runes wake up in teal-green light,', 'say the name of the hour between,', 'and the stubborn door will lean.'] },
    'splashy-carp': { t: 'The Mighty Flopper', r: ['A bucket on the planks, a fish gone wild:', 'all that flapping, and nothing gained. Mighty, but mild.'] },
    'bottomless-pantry-jar': { t: 'The Jar of Maybe-Jam', r: ['Through a door too small for the room beyond,', 'a rattling jar asks the day. (Which one? Bond?)'] },
    'royal-pillow-fort': { t: 'The Royal Pillow Fort', r: ['Where the crowned lay down their heads at night,', 'a fort of cushions demands a word. (Hint: cake. Quite.)'] },
    'guest-welcome-mint': { t: 'The Crowned Mint', r: ['On a guest-room pillow, so small and so sweet,', 'a mint wears a crown. Do not eat. (Do not eat!)'] },
    'nan-lucky-knot': { t: 'The Lucky Knot', r: ['By a net-mender\u2019s hearth on a driftwood board,', 'three rope rings hold the isle. Tie it true, tie it toward.'] },
    'half-built-boat': { t: 'The Growing Ship', r: ['A bottle on a bench holds a three-masted prize;', 'it is bigger than the bottle. Don\u2019t ask. (Wise.)'] },
    'lens-wink': { t: 'The Winking Lens', r: ['Up in the lamp room, where the great glass turns,', 'it winks, at night. A fire that learns.'] },
    'ruin-hum-stone': { t: 'The Humming Stone', r: ['Mossy stones stand round in a silent ring,', 'but one hums four notes when touched. Sing!'] },
    'portrait-snore': { t: 'The Sleepy Portrait', r: ['In the staircase hall, a frame hangs high,', 'its wizard snores while the stairs go by.'] },
    'stair-shuffle': { t: 'The Loose Step', r: ['One stair came off and learned to roam,', 'it trots the floor and calls it home.'] },
    'vault-moon-lock': { t: 'The Moon Lock', r: ['A crescent keyhole, a dent for a horn,', 'it waits for a stag that is born of the morn.'] },
    'vault-spare-key': { t: 'The Spare Key', r: ['A key on a nail, with a tag that says SPARE,', 'it opens nothing. (The note is quite fair.)'] },
    'tower-bell-ding': { t: 'The Lunch Bell', r: ['Once for fire, and twice for tea,', 'thrice means the spyglass fell. (Not me!)'] },
    'tower-pigeon-sentry': { t: 'Sergeant Crumb', r: ['High in the tower a guard stands tall,', 'in a tiny brass cap, and he salutes it all.'] },
    'gate-portal-swirl': { t: 'The Out-of-Service Portal', r: ['Where the sealed door slept, the light now spins,', 'with a sign that politely says where it begins.'] },
    'thornfox-puzzle-box': { t: 'The Box Inside the Box', r: ['A box says SOLVE me, so you do;', 'inside, a smaller one says boo.'] },
    'thornfox-burrow-door': { t: 'Mouse\'s Other Dormitory', r: ['A door the size of a button, round,', 'and a tenant who is never found.'] },
    'starmoth-star-chart': { t: 'The Chart with the Pin', r: ['Among the stars one pin stands true:', 'it says the dark spot is just you.'] },
    'starmoth-lamp-moth': { t: 'The Lamp Inspector', r: ['It circles the flame but is not lured;', 'it is checking the competition, assured.'] },
    'rim-thawed-teapot': { t: 'The Warm Teapot', r: ['Five fires lit, the great ice sighs,', 'and out comes tea, to no one\'s surprise.'] },
    'rim-ice-griffinwood': { t: 'Griffinwood in a Cube', r: ['A village small enough to hold,', 'with a fisher waving, brave and cold.'] },
    'rim-do-not-lick': { t: 'The Lesson of the Pole', r: ['The sign was clear, the sign was plain.', 'Someone learned it all again.'] },
    'rim-mitten-colony': { t: 'Fourteen Mittens', r: ['Lost singly, found in a heap,', 'they shuffle about and wish for a mate. (Keep.)'] },
    'rim-hart-hoofprints': { t: 'Hoofprints of Thought', r: ['Round and round on the glassy floe,', 'a stag spells out what he does not know.'] },
    'rim-aurora-box': { t: 'Aurora Complaints', r: ['A mailbox stands where the lights come down;', 'the note inside is green, and polite, and brown. (Almost.)'] },
    'rim-gate-reflection': { t: 'The Late Reflection', r: ['Step through the glass and look behind:', 'your twin is late, and rather kind.'] },
    'rim-inn-frozen-toast': { t: 'The Long Toast', r: ['Three friends raised mugs, and then, brrr:', 'the cheer froze solid where they were.'] },
    'rim-inn-mitten-colony': { t: 'Mittenburrow', r: ['Lost one by one, they found a home,', 'above the fire, no more to roam.'] },
    'rim-room1-frost-pillow': { t: 'Frost Pillow', r: ['Someone sleeps here every night and has never once been seen.', 'They left a note.'] },
    'rim-room1-window-frost': { t: 'Hello, Frost', r: ['A window that keeps trying to say one word,', 'and never quite finishes.'] },
    'rim-room2-blanket-fort': { t: 'Password, Please', r: ['Knock on the blanket.', 'Something small wants the password.'] },
    'rim-room2-kettle-lullaby': { t: 'The Flat Lullaby', r: ['A kettle that hums instead of boiling,', 'one note too flat.'] },
    'rim-fox-tail-count': { t: 'Count the Tails', r: ['Three, then four, then five, then more,', 'a shy one counts what it keeps in store.'] },
    'court-fountain-mutters': { t: 'The Muttering Fountain', r: ['The yard\'s water grumbles like a retired caretaker.', 'Listen close; it has opinions.'] },
    'court-lost-property': { t: 'Lost Property', r: ['Somebody on the gate watch has lost something round and metal.', 'It sits on a stool, with a label, behind a bench.'] },
    'court-sparrow-exams': { t: 'The Sparrow Who Sits Exams', r: ['One small bird is sitting an exam on the study table.', 'Its answer to question five was "seeds".'] },
    'common-ember-toast-plate': { t: 'Toast of the Day', r: ['A plate that is never empty and never cold.', 'The card on it is true every single day.'] },
    'common-ember-toast-clock': { t: 'Toast O\'Clock', r: ['Twelve numbers and one slice on the wall.', 'Every hand points at the same snack.'] },
    'common-tidewing-conch': { t: 'Somebody Else\'s Holiday', r: ['Hold it close and hear a holiday.', 'It is not yours, and it asks to go back.'] },
    'common-tidewing-tide-chart': { t: 'Two Tides, Both Meals', r: ['A chart that knows two times, both meals.', 'The rest, it admits, is guesswork.'] },
    'common-thornfox-acorn-jar': { t: 'Acorn Savings', r: ['A bank with no vault and a lid you can see through.', 'Withdrawals are for autumn, and for squirrels.'] },
    'common-thornfox-wanted-biscuit': { t: 'Wanted: One Biscuit', r: ['A poster for a crumb that has run away.', 'The reward is the other half.'] },
    'common-starmoth-star-jar': { t: 'Shy Starlight', r: ['A jar of light that is rather shy.', 'It glances out and thinks better of it.'] },
    'common-starmoth-orrery': { t: 'Three Minutes Late', r: ['Three small moons go round a gold sun.', 'One is always three minutes behind.'] },
    'clock-lost-minutes': { t: 'Lost Minutes', r: ['Minutes go missing somewhere.', 'Look for jars that label them.'] },
    'clock-pendulum-thought': { t: 'The Pendulum\'s Thought', r: ['Something swings, then hesitates.', 'It wonders if this is all.'] },
    'clock-spare-hours': { t: 'Spare Hours', r: ['Seven drawers, one empty.', 'Tuesday has been borrowed.'] },
    'clock-cog-fern': { t: 'The Cog Fern', r: ['A plant with leaves of gears.', 'Oil it, never wind it.'] },
    'clock-guardian-key': { t: 'Be Kind, Wind Him', r: ['The warden runs down eventually.', 'Be kind and wind him up.'] },
    'clock-mainspring': { t: 'The Mainspring', r: ['Lettuce is due at three, says the wyrm,', 'and not a minute before a quarter past.'] },
    'pir-wreck-bell': { t: 'The Bell That Is Wrong', r: ['Under the waves, something keeps the hour.', 'Badly. Listen near the broken ships.'] },
    'pir-wreck-figurehead': { t: 'Your Other Left', r: ['A wooden lady, up to her chin in the sea,', 'gives directions nobody should follow.'] },
    'pir-bottle-letter': { t: 'Not Until Thursday', r: ['Glass on the tide with paper inside.', 'Whoever wrote it is in no hurry.'] },
    'pir-plank-sign': { t: 'Mind the Step', r: ['Pirates have a famous walk.', 'Read the small print by the jetty.'] },
    'pir-x-marks-wrong': { t: 'Not Here', r: ['X marks the spot, they say.', 'Somebody got there first, and left a note.'] },
    'pir-nest-gull': { t: 'Lookout, Off Duty', r: ['High on a mast that is mostly underwater,', 'a one-eyed bird keeps a useless watch.'] },
    'pir-deck-tea-cannon': { t: 'The Morning Broadside', r: ['On a lion\'s ship, one gun fires breakfast.', 'Check what is in the barrels on deck.'] },
    'pir-deck-knitted-flag': { t: 'A Very Soft Jolly Roger', r: ['The flag looks fearsome from a distance.', 'Up close, it purls.'] },
    'pir-cabin-five-sleeves': { t: 'Five Sleeves', r: ['Five colours of yarn, one for each sleeve.', 'For walking between planes, mostly gangplanes.'] },
    'pir-cabin-mane-brush': { t: 'Slightly Frizzy', r: ['The captain is fearsome and majestic.', 'His mirror knows the rest.'] },
    'pir-tavern-octopus-wins': { t: 'Six Against One', r: ['In the rowdy tavern, a contest of arms.', 'One side has rather more of them.'] },
    'pir-tavern-shanty-board': { t: 'THAT One Again', r: ['A board of songs the regulars want.', 'They cannot agree, and both are right.'] },
    'pir-cave-echo': { t: 'A Sarcastic Echo', r: ['Call out in the dark under the headland.', 'Something answers, late, and rude.'] },
    'pir-cave-treasure': { t: 'The Real Treasure', r: ['The captain\'s map has the order:', 'first the bell, then the bird, then the bony grin.'] },
    'pir-lies-painted-moon': { t: 'A Pretty Good Moon', r: ['The crooked tower has no real light.', 'Look at what it shines through.'] },
    'pir-lies-logbook': { t: 'Ships Apologised To', r: ['The keeper keeps a tally of his sins,', 'and of his sorries, underlined twice.'] },
    'runes-sulking-desk': { t: 'The Magic Word', r: ['In the room of riddles, one desk will not talk.', 'Try being polite to the furniture.'] },
    'runes-chalk-riddle': { t: 'Upside-Down Answer', r: ['A riddle on the board, and its answer too,', 'if you turn your head the wrong way round.'] },
    'runes-lost-vowel': { t: 'The Runaway E', r: ['A rune is missing a letter.', 'It is hiding where the books are.'] },
    'music-shy-tuba': { t: 'The Shy Tuba', r: ['In the room of instruments, one is very shy.', 'It only plays when your back is turned.'] },
    'music-metronome-nap': { t: 'Tick... Tock...', r: ['Something keeps time in the Music Room.', 'Lately, it keeps it rather slowly.'] },
    'music-harp-hums': { t: 'Humming Along', r: ['Strings that sing without a player.', 'Click around: it will join in.'] },
    'green-grumpy-fern': { t: 'Do Not Compliment', r: ['Under the glass, a fern in a mood.', 'Read the label on its pot.'] },
    'green-tomato-confession': { t: 'Technically a Fruit', r: ['On the potting bench, a red confession.', 'The cucumbers are shocked.'] },
    'green-weather-dome': { t: 'Weather in a Jar', r: ['A cloud no bigger than a thumb.', 'It rains on one seedling only.'] },
    'maze-centre-sundial': { t: 'Five Minutes, I Promise', r: ['Find the heart of the hedges.', 'The time there is always an excuse.'] },
    'maze-signpost-lies': { t: 'This Way (Probably)', r: ['In the maze, a sign that wants to help.', 'It helps in every direction at once.'] },
    'maze-topiary-wink': { t: 'A Leafy Wink', r: ['A griffin made of hedge.', 'Watch it closely. Then watch it wink.'] },
    'study-globe-spin': { t: 'Not on Any Map', r: ['High in the royal tower, a world on a stand.', 'Spin it and see where it stops.'] },
    'study-ladder-shelf': { t: 'The Helpful Ladder', r: ['A ladder that rolls along the shelves.', 'It brings a book nobody wanted.'] },
    'quarters-tiny-crown': { t: 'The Bed\'s Crown', r: ['Where the court sleeps, even the bed is royal.', 'Look at the bedpost.'] },
    'quarters-guard-bear': { t: 'On Duty', r: ['A guard sleeps by the tower stair,', 'and so does his small, brave friend.'] },
    'cay-headstone-pun': { t: 'Signs of Trouble', r: ['On a foggy isle, the signposts have a sense of humour.', 'Read the driftwood boards. Groan.'] },
    'cay-hat-seeks-head': { t: 'Hat Seeks Head', r: ['A hat with no one under it,', 'searching the sand for what it lost.'] },
    'cay-roarick-hides': { t: 'Tactical Position', r: ['The bravest captain on the sea', 'is not hiding behind those barrels. Look at night.'] },
    'hulk-boo-mirror': { t: 'Boo Back', r: ['In the hollow hull, a ghost rehearses.', 'His reflection is better at it.'] },
    'gear-teacup-conveyor': { t: 'Tea Time, Always', r: ['Beyond the spring, the cups ride in a line.', 'One of them has whiskers. Look twice.'] },
    'gear-pell-windup': { t: 'Polite to a Fault', r: ['The tinkerer bows to every visitor.', 'Greet him thrice and watch him wind down.'] },
    'clocks-tuesday-twice': { t: 'The Bell Door', r: ['To reach the stopped clocks, ring the bells:', 'the middle child first, then the baby, then the giant.'] },
    'clocks-cuckoo-strike': { t: 'Down Tools', r: ['In the hall of still hands, one bird has had enough.', 'Find the cuckoo with a tiny sign.'] },
    'home-hoot-teapot': { t: 'A Gift, As A Joke', r: ['Behind the owls\' loft there is a door marked HOME.', 'Lift the lid of the teapot. It will have something to say.'] },
    'home-letter-sorter': { t: 'Not For Dragons', r: ['In the keeper\'s cottage, a brass machine sorts the post.', 'Turn the crank and see where your letter lands.'] },
    'quay-not-sinking': { t: 'Not Sinking', r: ['On the Quay, a laundry tub dreams of the open sea.', 'Give her three good taps and see what she does.'] },
    'quay-heron-blink': { t: 'Post Haste', r: ['A heron on the Quay has not moved all day.', 'Herons get sleepy when the sun goes down.'] },
    'quay-cat-in-charge': { t: 'Management', r: ['A house on the Quay is looked after while its owner is away.', 'Knock on the window after dark.'] },
    'quay-scarecrow-back': { t: 'Wish You Were Here', r: ['The Quay farm is missing someone who keeps the crows away.', 'He comes home when the leaves turn.'] },
    'cellar-chocolate-coins': { t: 'Rich Beyond Measure', r: ['Below the ghost ship, a landlady keeps her savings.', 'Some treasure melts in your hand.'] },
    'duchess-umbrella': { t: 'A Private Raincloud', r: ['Some mornings, rivals come ashore in Griffinwood.', 'Look under the smallest umbrella.'] },
    'hulk-snoring-chest': { t: 'A Very Long Century', r: ['Inside the ghost ship, something snores.', 'Whatever you do, do not open the lid.'] },
    'rival-duck-figurehead': { t: 'Never Once Dry', r: ['A rival ship with a royal bird on its bow.', 'It is, of course, slightly damp.'] },
    'rival-sock-cannonball': { t: 'Out of Shot', r: ['After the duel, look along the sand', 'for the softest cannonball ever fired.'] },
    'rival-scoreboard': { t: 'Also Winning', r: ['Two crews, one piece of chalk,', 'and a score nobody agrees on.'] },
    'duchess-tea-bucket': { t: 'Sea Temperature', r: ['Aboard the damp ship, tea is served', 'in the most seaworthy way possible.'] },
    'dive-octopus-helmet': { t: 'Strange Outfit', r: ['Dive into the bow of a wreck.', 'Someone has moved into the old helmet.'] },
    'forest-snail-tower': { t: 'Lights On Upstairs', r: ['Something slow in the old wood', 'carries a house. Knock, and see who is in.'] },
    'forest-sentinel-cap': { t: 'Too Keen', r: ['A very small guard salutes the passers-by.', 'Make him do it three times.'] },
    'forest-hushling-sneeze': { t: 'Quiet, Please', r: ['It tells you to hush before you speak.', 'Let it say so twice.'] },
    'forest-stone-nose': { t: 'A Better Question', r: ['A great head lies asleep in the moss.', 'Be rude to the middle of its face.'] },
    'forest-glade-pool': { t: 'When the Little Lamp Wakes', r: ['After dark, wake the lantern and follow its children,', 'three times over. Then look down into still water.'] },
    'garden-warden-trim': { t: 'Neat as a Pin', r: ['A caretaker with shears tidies itself in the old garden.', 'Watch it three times. On the third, it notices you.'] },
    'garden-newt-splash': { t: 'Ask Properly', r: ['A little diver sits by a fountain with no water.', 'Ask after dark, and the water will follow.'] },
    'garden-moth-lost': { t: 'Where Was I Going?', r: ['A moth with a lantern will lead you somewhere.', 'Follow it once more. It will not remember where.'] },
    'garden-statue-hat': { t: 'A Hat Within a Hat', r: ['A stone gardener wears moss for a hat.', 'Something small lives in it, and wants you gone.'] },
    'garden-hall-doormat': { t: 'Please Dig', r: ['A great hall is buried to its windows,', 'and still keeps a doormat out for visitors.'] },
    'garden-fountain-wish': { t: 'Moonlit Face', r: ['Fill the fountain after dark,', 'then look in. Look kind.'] },
    'quay-maudie-fish-window': { t: 'A Window for Fish', r: ['In the net-mender\'s loft, a net has a hole.', 'It is not a hole. Ask what it is.'] },
    'quay-nettle-map': { t: 'Here Be Ducks', r: ['A small girl has drawn the whole world.', 'Read the biggest words, right in the middle.'] },
    'quay-brake-houdini-poster': { t: 'One Cuddle', r: ['On a farmhouse wall, a hen is wanted.', 'The reward is very small, and very warm.'] },
    'mill-sails-turn': { t: 'Catch the Wind', r: ['A sleeper in the gears, four sails bare.', 'Wake one, dress all, and wait for the seeds to fly.'] },
    'orchard-blossom-swirl': { t: 'Old Pippin\'s Secret', r: ['The oldest tree on the hill keeps quiet all year.', 'Touch it when it blooms, and it will show you its heart.'] },
    'crow-polished-apple': { t: 'Returned with Interest', r: ['A thief in black, with an eye for apples.', 'Ask it three times, and it gives one back, shining.'] },
    'hare-shadow-race': { t: 'Racing the Sails', r: ['When the mill turns and the sun goes low,', 'someone long-eared runs rings round the shadows.'] },
    'harvest-moon': { t: 'Once a Year', r: ['On an autumn night, look up over the hill.', 'Something big, round and orange is sitting on it.'] },
    'mill-cake-not-a-lie': { t: 'Not a Lie', r: ['In the miller\'s kitchen, a book of recipes.', 'One page makes a promise about cake.'] },
    'quay-cat-treaty': { t: 'Clause Two', r: ['The cat lets you in, once you have caught it at night.', 'Find the agreement on the wall. Read clause two.'] },
    'dive-left-boots': { t: 'Forty-One Left Feet', r: ['A sunken cabin, a treasure chest.', 'Its treasure is only half a pair.'] },
    'stairs-upside-reader': { t: 'The Book That Fell Up', r: ['When a stair turns over and hangs from the height,', 'a reader stays calm. Startle him. (Look up, not right.)'] },
    'barn-loft-cat': { t: 'Thank You, Moss', r: ['High in a red room, a grey cat keeps the hay.', 'Ask her three times, and she gives some away.'] },
    'barn-houdini-latch': { t: 'Escaped (Again)', r: ['A nest box with a latch that does not hold.', 'Open it. Whoever lives there left long ago. (This morning.)'] },
    'shed-patient-spider': { t: 'A Word From the Corner', r: ['Where the slipway runs down, by the half-tarred keel,', 'someone small in a corner has something to tell.'] },
    'dive-octopus-ink': { t: 'Ink, Smiling', r: ['Under the sea, in a drowned captain\'s room,', 'a shy one peeks out. Say hello three times. Boom.'] },
    'velmarrow-postcard': { t: 'Wish You Were Here', r: ['A gate in the castle wall leads west.', 'Come home through it three times: the road sends its best.'] },
    'pell-lunch': { t: 'Lunch Is a State of Mind', r: ['A road crew of one, a milestone, a tin.', 'Look in three times. Watch the lunch grow thin.'] },
    'pim-jar-of-air': { t: 'Forty Rupees', r: ['A pack three times the size of the man.', 'Shop with him thrice. Pay if you can. (You can\'t.)'] },
    'sorry-lot-biscuit': { t: 'Stand and Deliver (Please)', r: ['Three behind a bush that hides none of them.', 'Let them rob you. They are sorry. They will make amends.'] },
    'fernfox-fold': { t: 'A Very Good Fern', r: ['Four ferns by the west road; one has a tail.', 'It changes each day. Try them without fail.'] },
    'mossback-scarecrow': { t: 'The Smallest Scarecrow', r: ['Someone slow carries a garden on their back.', 'Look closely, three times. Something is keeping watch.'] },
    'fort-ledger-names': { t: 'Seven Spellings', r: ['Inside the fort, a ledger of all who pass.', 'You are in it. Several times. None of them right.'] },
    // v31: the Sallow Flats and the Rumbleback Mesas
    'cactus-hat': { t: 'Hats Off', r: ['Out on the sand stands one green gent in a straw brim.', 'Greet him three times and he will greet you back.'] },
    'resting-stake': { t: 'Long Road', r: ['The road is marked by posts in a line.', 'One of them is having a lie-down. Help it up.'] },
    'drifters-strike': { t: 'No Hay No Way', r: ['Three riders who no longer ride.', 'Read what their horses are carrying.'] },
    'sandwhale-breach': { t: 'Whumph', r: ['A fin in the far dunes, swimming in sand.', 'Once a day, around mid-morning, it leaps. Be watching.'] },
    'mirage-water': { t: 'What You Want Most', r: ['A pale moth circles the hatted cactus.', 'Catch it at the top of the day, when the sun is highest.'] },
    'dustspur-weather-names': { t: 'Very Dry', r: ['Four horses in a stable, named for the sky.', 'The dial on the wall says where the names came from.'] },
    'echo-politeness': { t: 'Good Acoustics', r: ['Down in the canyon, two shout up at the bridge.', 'Let them shout three times. Listen to what comes back.'] },
    'goat-cloud': { t: 'Bop', r: ['A goat on a pillar watches the sky.', 'When a little cloud wanders too close, give the goat a nudge.'] },
    'rope-bridge-middle': { t: 'Three Notes', r: ['A bridge of rope over a red canyon.', 'Stop right in the middle. The wind has a tune for you.'] },
    'sabra-opinions': { t: 'The Gold Cup', r: ['Tea and opinions, both free, under a striped awning.', 'Ask her three times what she thinks of you.'] },
    'welcome-banner': { t: 'Finished!', r: ['On the cliff edge, a cable car down to the rainy city.', 'Look up at the banner three times, and listen.'] },
    'velmarrow-rain-jar': { t: 'Still Raining', r: ['A caravan on the mesa, a shelf of jars.', 'One of them holds weather from somewhere else.'] },
    'stake-owl-peek': { t: 'Hello Hello Hello', r: ['On the sand, a stake is someone\'s front door.', 'When the owner is up, say hello three times.'] },
    'jackalope-dusk': { t: 'Antlers at Dusk', r: ['A hare with a crown of thorn, out on the flats.', 'It only comes out as the sun goes down. Look along the far south edge.'] },
    'wyrmling-smoke-ring': { t: 'A Perfect Ring', r: ['Something small and copper sleeps on the canyon rim.', 'Wake it gently three times. Not in the rain.'] },
    // v32: Velmarrow, the Grand Canal
    'heron-tower': { t: 'One Drop at a Time', r: ['On the tallest tower in the rainy city stands a bird of gold.', 'Look up past the rooftops, beyond the edge, and tap it.'] },
    'statue-wink': { t: 'A Stone Wink', r: ['A face in a crown waits under the water by the heron\'s bridge.', 'Visit it in the evening. It has something to tell you, without words.'] },
    'dry-bridge-queue': { t: 'The Speed of Politeness', r: ['There is one place in the city where it never rains, and so a queue.', 'Wait your turn three times. Then look up.'] },
    'noble-cloud': { t: 'Positively Drenched', r: ['A lord with his very own weather.', 'Poke it three times. He will thank you.'] },
    'fountain-rupee': { t: 'One Luck, Owed', r: ['Fountain Square: a heron that spits water and takes wishes.', 'Toss in what you have, which is nothing, twice.'] },
    'letter-for-you': { t: 'Redirected Nine Times', r: ['Every letter in the city is stamped twice.', 'Somewhere in the sorting, one has your name on it.'] },
    'driest-cake': { t: 'The Driest Thing in Velmarrow', r: ['Under glass, in the rainiest city, something stays perfectly dry.', 'Tap the dome three times.'] },
    'gondolier-song': { t: 'Badly and Proudly', r: ['The gondoliers keep a hammock, a map and a song.', 'Ask the otter to sing it, all the way through.'] },
    'tower-forwards': { t: 'The Right Way Round', r: ['In Crooked Square, a tower that tells the time backwards.', 'Tap it three times, and watch everyone look up.'] },
    'gossip-arch': { t: 'Nice, and True', r: ['Two houses lean together over Lean Street to talk.', 'Stand under them twice, and listen to what they say about you.'] },
    'regret-steps': { t: 'Now, What Were We Doing?', r: ['A stair that people climb halfway, then come back down.', 'Climb it three times to reach the top.'] },
    'lamp-chat': { t: 'Lit, and Out Again', r: ['At dusk, a hedgehog lights the lamps, one by one.', 'Talk to him three times. The lamp will not wait.'] },
    'cousin-letter': { t: 'Regards to Tuesday', r: ['Two cousins, wound by the same hand, in opposite directions.', 'Read what they pinned to the clockmaker\'s wall.'] },
    'raining-umbrella': { t: 'The Homesick', r: ['An umbrella shop with very unusual stock.', 'Open the one in the window, three times.'] },
    'drying-book': { t: 'Chapter One', r: ['In the leaning bookshop, books hang on a line like washing.', 'Unpeg the wettest one, and read its title.'] },
    'rare-books': { t: 'Every Time', r: ['Up the rolling ladder, a cabinet of rare books under glass.', 'Tap it three times, and see what Volume Two has been doing.'] },
    'wrong-bell': { t: 'Once, Right', r: ['On the heights, the bells get the tune wrong.', 'Wave up at them three times. Encouragement helps.'] },
    'gargoyle-umbrella': { t: 'Priorities', r: ['High on the bell tower, one stone face holds something small.', 'It is not for him.'] },
    'frog-chorus': { t: 'From the Back', r: ['At noon, the choir walks the square.', 'Look behind them. Lower.'] },
    'rose-window': { t: 'Colours on the Cobbles', r: ['The great round window, when the day turns gold.', 'Look at it at dusk.'] },
    'choir-finish': { t: 'The Last Note', r: ['In the nave, a choir that never reaches the end.', 'Sit in the stalls and listen. Then listen again. Then once more.'] },
    'smallest-bell': { t: 'For Cats Only', r: ['In the tower, the smallest bell of all, by the window.', 'You will not hear it. Somebody else might.'] },
    'overdue-book': { t: 'One Rupee', r: ['In the Archives, something came back very late.', 'Look on the returns trolley.'] },
    'stilt-late': { t: 'Half a Step', r: ['Three times a day, the guard changes on the square.', 'Watch the tallest one while they march.'] },
    'topiary-duck': { t: 'Completely Unplanned', r: ['In the royal gardens, a hedge has been clipped into somebody\'s ship.', 'Look at its bill.'] },
    'dry-fountain': { t: 'Never Switched On', r: ['The palace fountain has three tiers and one secret.', 'Ask yourself: is it on?'] },
    'maze-centre': { t: 'Still Wet', r: ['The hedges on the island hide a middle.', 'Get to it. Read the sign.'] },
    'balcony-wave': { t: 'The Royal Wave', r: ['Some nights, somebody steps out above the great doors.', 'Wave. Politely.'] },
    'throne-towel': { t: 'Protocol', r: ['In the throne room there is one seat you should not sit in.', 'Sit in it.'] },
    'portrait-cloud': { t: 'A Wandering Cloud', r: ['Nine Duchesses, nine little clouds. Or are there?', 'Keep looking along the gallery wall.'] },
    'sock-ledger': { t: 'Four Hundred Pairs', r: ['On the Duchess\'s desk, the household accounts.', 'What does a cannon need?'] },
    'telescope-pier': { t: 'The Other Hat', r: ['Upstairs at the Crown, something brass points at the sea.', 'Look through it. Look for home.'] },
    'sunken-wink': { t: 'Under the Water', r: ['In the Sunken Ward, an old face looks up from the canal.', 'Look at it more than once.'] },
    'door-on-water': { t: 'Please Knock', r: ['Some front doors in the Ward open straight onto the water.', 'Knock. Somebody likes it.'] },
    'passage-under': { t: 'Lost and Found', r: ['The little stone bridge in the Ward hides something underneath.', 'Look under it.'] },
    'diver-wave': { t: 'A Wave from Below', r: ['Somebody polishes the lights under the water.', 'Follow her bubbles. Patiently.'] },
    'level-gauge': { t: 'Here. Always.', r: ['Hob checks the water every morning.', 'Read his gauge on the square.'] },
    'level-bubble': { t: 'Perfectly Level', r: ['Behind the round door, something small is perfectly centred.', 'Look by the door, on the wall.'] },
    'bells-hum': { t: 'They Remember', r: ['Under a green dome, five bells.', 'Sit down and wait.'] },
    'ferry-timetable': { t: 'Departs: Whenever', r: ['By the rain ferry, a board of times.', 'Read it.'] },
    'hat-goats': { t: 'All the Hats', r: ['North of the orchard, three goats in borrowed hats.', 'Find where they sit to admire them.'] },
    'mossback-boulder': { t: 'A Blinking Boulder', r: ['A mossy boulder out in the lake.', 'Boulders do not usually blink. Tap it until it does.'] },
    'skate-figure': { t: 'A Perfect Eight', r: ['When the lake freezes, the slowest bear skates.', 'Watch him in the evening, in winter.'] },
    'star-rock': { t: 'A Star Rock', r: ['A cub collects pieces of the star.', 'Say hello. He wants to share.'] },
    'guest-book': { t: 'Signed in Hoofprints', r: ['In the lodge, everyone signs the book.', 'Read every page.'] },
    'seventh-pancake': { t: 'Have an Eighth', r: ['In the lodge kitchen, the pancakes never end.', 'Count them. Hazel is.'] },
    'boot-catch': { t: 'The One That Didn\'t Get Away', r: ['The fisher\'s finest catch hangs on his wall.', 'Look at it closely.'] },
    'goat-roll-call': { t: 'All Present (Minus Three)', r: ['A shepherd counts his flock by song, and loses count.', 'Keep him company until he gets to forty.'] },
    'marmot-pretend': { t: 'What Whistle?', r: ['A meadow sentry whistles a warning.', 'Then ask it about the whistle.'] },
    'meadow-crown': { t: 'For the Goat Who Wins', r: ['Something pretty is left on the wall in the meadow.', 'Wear it. You won.'] },
    'song-sheet': { t: 'Verse Forty-One', r: ['A counting song pinned to a bothy wall.', 'Read it to the very bottom.'] },
    'goat-kettle': { t: 'Tea\'s Ready', r: ['A kettle by a shepherd\'s hearth has a face.', 'Wait for it to boil.'] },
    'sorry-rocks': { t: 'A Full Apology', r: ['Rocks fall at the foot of the cliff. They feel bad about it.', 'Catch them while they are still on the road.'] },
    'otter-slide': { t: 'Down the Falls', r: ['Something comes down the waterfall on purpose.', 'Watch the spray pool closely.'] },
    'dwarf-nod': { t: 'A Very Small Nod', r: ['A gruff dwarf guards a shut door.', 'Keep coming back. He is counting.'] },
    'lift-bell': { t: 'Regular', r: ['A basket rides up beside the falls.', 'Ride it three times.'] },
    'winch-log': { t: 'Raised: 1 Walker', r: ['The winch-keeper writes everything down.', 'Read the log twice.'] },
    'beard-compliment': { t: 'It IS a Good Beard', r: ['A gruff dwarf asks a toll at the great door.', 'Pay it the kindest way.'] },
    'theory-board': { t: 'Every Theory', r: ['In the hold, every dwarf has a theory about the star.', 'Read the board to the very last note.'] },
    'gatekeeper-halt': { t: 'HALT (Twice)', r: ['Two old gatekeepers guard the great stair.', 'Say hello. Brace yourself.'] },
    'colder-lantern': { t: 'Only Colder', r: ['A market stall promises lanterns like yours.', 'Show her yours and ask.'] },
    'coracle-spin': { t: 'Round and Round', r: ['A little round boat on the underground lake.', 'Give it a push.'] },
    'stern-notice': { t: 'Rule Eleven', r: ['The guest house has a great many rules.', 'Read them all. The last one is the point.'] },
    'forty-years': { t: 'Best Friend: 1', r: ['Two gatekeepers keep score of everything.', 'Read the scoreboard to the bottom.'] },
    'lantern-mark': { t: 'The Old Mark', r: ['A lantern-maker in the hold knows every maker\'s mark.', 'Put your warm lantern on her bench.'] },
    'they-agreed': { t: 'They Agreed', r: ['Two gatekeepers have argued for forty years.', 'Show them you know what the statue holds, and what the fish know.'] },
    'cart-loop': { t: 'Regular Rider', r: ['Carts go round and round the Forge Deeps.', 'Ride the loop three times.'] },
    'blue-fire': { t: 'Blue Fire', r: ['The great forge burns orange by day.', 'Look at it late at night.'] },
    'crystal-echo': { t: 'Knock, Knock', r: ['The crystal veins in the Deeps hum.', 'Knock on them, three times.'] },
    'anvil-song': { t: 'The Anvil\'s Song', r: ['A great anvil rings a different note each time.', 'Keep striking until it makes a tune.'] },
    'salamander-nap': { t: 'Fast Asleep', r: ['Something warm sleeps in the forge hall.', 'Look in the coals.'] },
    'cart-names': { t: 'Gone in Hats', r: ['Every cart in the depot has a name.', 'Read them all, twice.'] },
    'hundred-bowls': { t: 'Ninety-Nine and One', r: ['Lunch for a hundred, in the miners\' kitchen.', 'Count the bowls.'] },
    'flue-permission': { t: 'Quietly', r: ['A disused stair in the Deeps goes up.', 'Work out what the veins, the bucket and the song mean, then try the stair.'] },
    'star-home': { t: 'Goodnight, Little Light', r: ['Something small and gold sleeps at the top of the mountain.', 'Find every clue, then wake it gently on a clear night.'] },
    'watch-rota': { t: 'Allowed', r: ['Somebody always sits with the star.', 'Read the whole watch rota.'] },
    'warm-bowl': { t: 'A Very Small Amount', r: ['Something tiny and golden sits beside the nest.', 'Look at it.'] },
    'oldest-chart': { t: 'The Gap in the Sky', r: ['A brass telescope at the top of the world.', 'Look through it after dark.'] },
    'watch-log': { t: 'Slept Well', r: ['The watchers write down every night.', 'Read the logbook to the newest entry.'] },
    'new-star': { t: 'It Knows You', r: ['Something new shines over Griffinwood.', 'Look up at night, once it has gone home.'] },
    'star-visit': { t: 'A Visitor', r: ['Now and then, something drifts over the village at night.', 'Catch it, one night in seven.'] },
    'forty-goats': { t: 'Forty!', r: ['A shepherd has never once finished his count.', 'Help the star home, then let the goats come home too.'] },
    // v43: Underneath, the Crossways
    'bucket-ride': { t: 'Going Down', r: ['The village well breathes warm, and smells of toast.', 'Lean over it twice. The bucket is big enough to sit in.'] },
    'loose-flagstone': { t: 'Tock, Tock', r: ['In the castle vault, one flagstone rocks underfoot.', 'Tap it, then lift it.'] },
    'swinging-bookcase': { t: 'A Very Short History', r: ['One book in the Academy library will not come off the shelf.', 'Find it on the left-hand stacks, and pull. Twice.'] },
    'all-three-ways': { t: 'A Proper Underneather', r: ['Three ways down, one junction.', 'Find the well, the vault and the library, then read the signpost.'] },
    'organised-worms': { t: 'Worms, but Organised', r: ['Somebody crosses the brick path very carefully.', 'Wait for them. Then wait some more.'] },
    'tunnel-theories': { t: 'Theories Welcome', r: ['Everybody down here has an idea about who dug it.', 'Read every theory on the chalkboard.'] },
    'lost-property': { t: 'Lost Property', r: ['Everything that ever fell down the well is kept.', 'Read the whole shelf in the station office.'] },
    'extra-cup': { t: 'For Whoever Comes Down', r: ['Count the cups on a tea table underground.', 'Then count them again.'] },
    'first-train': { t: 'The First Train', r: ['One line, one cart, and mushrooms on it.', 'Find all three ways down, then ride east.'] },
    'bouncy-cap': { t: 'Boing', r: ['One gold glowcap wobbles when you poke it.', 'Bounce three times.'] },
    'puffball-sneeze': { t: 'Bless You', r: ['Two young mushrooms get very excited.', 'Talk to the twins until one of them sneezes.'] },
    'bigcap-shuffles': { t: 'With a Sound Like a Sofa', r: ['Something enormous sleeps in the east archway.', 'Find all three clues in the caverns, then ask the Elder.'] },
    'slow-clock': { t: 'Tick', r: ['A clock in a mushroom ticks once a day.', 'Wait for it. Three times.'] },
    'bath-snails': { t: 'The Great Bath Race', r: ['Three snails, one rim, nineteen days.', 'Watch the race to the finish.'] },
    'moonless-bloom': { t: 'A Moon Underground', r: ['One bed in the spore garden never glows by day.', 'Come back at night.'] },
    'every-lamp': { t: 'Now It Looks Like Home', r: ['A whole town under the town, dark for three hundred years.', 'Ask the sprites to light every lamp.'] },
    'hopscotch': { t: 'One, Two, Three-Four', r: ['Chalk on the old cobbles, still there.', 'Hop it. Without a wobble. (Third time lucky.)'] },
    'market-echo': { t: 'Apples, Four a Penny', r: ['Something under an old market awning remembers.', 'Say hello. Then say it again. And again.'] },
    'hall-doors': { t: 'Three Hundred Years of Creak', r: ['Great doors at the end of the old street.', 'Light the town, and know the streets, the bread and the slate.'] },
    'oven-warm': { t: 'Warm Again', r: ['A bakery with a cold oven is wrong.', 'Look inside the oven, then ask a sprite.'] },
    'chalk-griffin': { t: 'It Was Kind', r: ['The last lesson on an old blackboard has room for one more line.', 'Read it, then add yours.'] },
    'sprite-beds': { t: 'For Whoever We Meet', r: ['Old lanterns on a shelf, with something soft inside.', 'Look closer.'] },
    'founders-toast': { t: 'To the Founders', r: ['Long tables, still laid, in a hall full of echoes.', 'Raise a cup. Three times.'] },
    'owl-hour': { t: 'On the Hour', r: ['Something grey nests in an old banner.', 'Visit it twice; it keeps very good time.'] },
    'old-map': { t: 'The Fountain Is a Door', r: ['A map of two towns, one above the other.', 'Look at it, then look closer.'] },
    'going-up-feast': { t: 'Breakfast in the Sun', r: ['A menu for the last feast before going up.', 'Read it to the very bottom.'] },
    'up-into-the-light': { t: 'Up Into the Light', r: ['A lock at the top of a very long stair.', 'Remember everything (all twelve clues), then turn it.'] },
    'gold-feather': { t: 'Not Dropped, Left', r: ['Something gold is lying on the east dock.', 'It knows which way it wants to go.'] },
    'boat-named': { t: 'A Very Small Brush', r: ['Beside the east dock bobs a boat with nothing on the back.', 'Bring the feather, and choose.'] },
    'spare-crown': { t: 'Spare. If Found.', r: ['On Emberdown, the shiniest nest has something royal in it.', 'Look, with empty hands.'] },
    'teaspoon-nest': { t: 'Four Hundred and Twelve', r: ['So that is where they all go.', 'One nest, one sort of cutlery. Count them.'] },
    'round-door': { t: 'A Place for Everything', r: ['Five treasures have rolled out of bed.', 'Shiny with shiny, blue with blue, and a door that likes things tidy.'] },
    'dragon-pillow': { t: 'About as Big as a Button', r: ['In the old hoard, the best thing is not the gold.', 'Lie down.'] },
    'shell-teacups': { t: 'Never Mention It to Him', r: ['Sixteen shells on a shelf in a small warm cave.', 'One of them has a wobbly letter on it.'] },
    'highest-nest': { t: 'That Is Where They Went', r: ['Up the vine steps, to the top of the crag.', 'Look east.'] },
    'bridge-mender': { t: 'The Looking and the Not Looking', r: ['On the Windsteps, the bridges have holes in them.', 'Somebody has to choose the planks. All three bridges.'] },
    'kite-maker': { t: 'Paper, Glue and Hope', r: ['There is no wind. Build one anyway.', 'Bristle\u2019s table, in the Kite Loft.'] },
    'sock-tail': { t: 'I Name No Names', r: ['A kite needs a tail. Some tails are warmer than others.', 'Rebuild your kite until it has odd ones.'] },
    'yak-sneeze': { t: 'Bless You', r: ['The wind has a door, and something is asleep in it.', 'It snores. A kite could fly on that.'] },
    'three-stories': { t: 'It Was a Tuesday', r: ['A hundred griffins, or nine, or three.', 'Ask a kite-maker, a tea-maker and a washer of socks.'] },
    'ginkgo-tail': { t: 'He Let You', r: ['Somebody small hides in the teahouse.', 'Not the first basket. Not the second.'] },
    'not-a-kite': { t: 'A Very Good Likeness', r: ['Among the kites of Highstring hangs one that is not.', 'It blinks.'] },
    'old-perch': { t: 'The Deepest Dent', r: ['Over the second bridge, a stone worn smooth by large feet.', 'Sit where the dent is deepest.'] },
    'home-kite': { t: 'Where You Live', r: ['Once the wind is back, look at your own east dock.', 'Something of yours is flying there.'] },
    'great-kite': { t: 'It Only Likes You', r: ['The cloud stairs are too windy for feet.', 'Read the note. A sail, a rope, and some bamboo.'] },
    'first-flight': { t: 'Think Light Thoughts', r: ['Somebody has built a kite the size of a house.', 'Hold on.'] },
    'very-big-door': { t: 'Three Polite Knocks', r: ['The tower\u2019s front door is as tall as a house.', 'Knock anyway.'] },
    'mizzle-tales': { t: 'All the Way to the End', r: ['Mizzle has not spoken to anybody for forty years.', 'Keep listening. It is worth it.'] },
    'rain-at-home': { t: 'That Was You', r: ['Four levers, and one of them is blue.', 'Look out of the window afterwards.'] },
    'diary-day-one': { t: 'I Hope Somebody Saw', r: ['Forty years of weather diaries have a first page.', 'It is at the very end of the bottom shelf.'] },
    'cloud-trout': { t: 'Mostly Not There', r: ['Something jumps in the sea of cloud.', 'Be patient. Third time lucky.'] },
    'four-perches': { t: 'For Visitors. Take Your Time', r: ['Each great stone knows the way to the next, but only in its own weather.', 'Look at the pictures by the door.'] },
    'gold-gap': { t: 'Somebody Is Home', r: ['The highest peak is always in cloud. Always.', 'Follow all four perches, and look up.'] },
    'fetched': { t: 'He Was Passing', r: ['Nobody goes to the Aerie. You have to be fetched.', 'The fourth perch, and a gold feather, held up high.'] },
    'under-thane': { t: 'That Was My Knee', r: ['Old Thane is sitting on something.', 'Ask him to stand up. Ask again. Ask again.'] },
    'pie-tile': { t: 'Clonk', r: ['A pie the size of a cartwheel, for sharing.', 'Keep going until you reach the middle.'] },
    'packed-already': { t: 'Is This Your Castle?', r: ['Somebody small is going somewhere.', 'Peep in the suitcase, in the nursery.'] },
    'safe-safe-safe': { t: 'And the Little Girl Who Waved', r: ['The eldest griffin has a very long list.', 'Listen right to the last line.'] },
    'the-rota': { t: 'Everybody Gets a Turn', r: ['Five hooks, and only one tile.', 'Under him, in the beans, in the pie, under a cushion.'] },
    'small-chair': { t: 'Kept for You', r: ['Twelve clues, five tiles, and one small chair.', 'Sit down. It is a good story.'] },
    'flypast': { t: 'Wing to Wing', r: ['Once they know you, watch the sky over Griffinwood at sunset.', 'Every third evening, or straight after the story.'] },
    'smudge-down': { t: 'A Roof With Nobody On It', r: ['It has gone quiet on the blue cottage roof.', 'Somebody up there has finished being asleep.'] },
    'moss-packed': { t: 'I Can Hardly Leave You Behind', r: ['A trowel, some spectacles, and a very large scarf.', 'She has been meaning to look for them since spring.'] },
    'not-a-shawl': { t: 'It Was Never a Shawl', r: ['Mother Moss breathes in. And in. And in.', 'Hold on to something. The something can be her.'] },
    'leaning-hill': { t: 'The Hill Leaned Back', r: ['The hills of Embermarch are warm.', 'Keep one company for a while.'] },
    'hill-turns-over': { t: 'Just Getting Comfortable', r: ['Wait by a hill in Embermarch.', 'Now and then, one of them wants the other side of the pillow.'] },
    'a-comb-over': { t: 'A Comb-Over', r: ['A comb as long as a cart needs somebody on the other end.', 'Have a go. Then have another.'] },
    'his-own-size': { t: 'Somebody His Own Size', r: ['Smudge is too shy to say hello first.', 'Three small dragons are out in the long grass. Go and make friends.'] },
    'tea-thimble': { t: 'The Best Sip of Tea', r: ['A house made of one dropped scale.', 'Mind your knees, and say yes to tea.'] },
    'just-in-case': { t: 'Just in Case', r: ['Every morning they make one pancake, for somebody who might wake up.', 'It takes everybody to flip it. Perhaps three goes.'] },
    'under-the-wing': { t: 'Here. Here. Here.', r: ['When four small dragons are friends, they will show you where they sleep.', 'Lie down in the middle.'] },
    'combed-grass': { t: 'Where the Combings Went', r: ['The road to the mountains is shut, and the kettle is quiet.', 'Something has been going down that pipe for forty years.'] },
    'better-hat': { t: 'A Better Hat', r: ['A snow monkey is wearing something heavy.', 'He might be open to offers. Try the things people have left lying about.'] },
    'un-pile': { t: 'How It Comes Apart', r: ['Three teenagers have made a statement, out of rocks.', 'Start at the top.'] },
    'sponge-pop': { t: 'Like a Cork', r: ['Something has drunk the whole of the bottom pool.', 'It will take four small dragons, and somebody to say "heave".'] },
    'good-long-soak': { t: 'A Good Long Soak', r: ['When the water is warm again, somebody will hand you a towel.', 'Take it.'] },
    'first-flame': { t: 'AAAAH-CHOO', r: ['A smoke ring. A bubble. A very small spark that says pip.', 'What he needs is a pinch of something.'] },
    'giant-duck': { t: 'Travel Size', r: ['There is something large, yellow and patient in the bathhouse.', 'Press it.'] },
    'own-lantern': { t: 'A Hook Kept Free', r: ['Once the lanterns are lit, Wick will let you choose.', 'Whichever one you looked at first.'] },
    'cool-teens': { t: 'Meant to Do That', r: ['Clove, Rumble and Sorrel are leaning on things.', 'Watch the things.'] },
    'toasted-something': { t: 'What Is It? Toasted', r: ['Old Cumin toasts things on sticks.', 'At dusk, they are on the house.'] },
    'fortune-yesterday': { t: 'I See Breakfast', r: ['There is a purple stall at the far end of the night market.', 'She will tell you everything about yesterday.'] },
    'hook-a-duck': { t: 'Three Ducks, Please', r: ['The blue and white stall opens at dusk.', 'You will want a steady hand.'] },
    'right-mask': { t: 'A Good Eye', r: ['Somebody keeps peeping round a curtain at the night market.', 'Remember the face.'] },
    'lantern-tune': { t: 'With Twiddly Bits', r: ['Chime can play the lanterns.', 'So can you, if you watch.'] },
    'wind-up-win': { t: 'By a Nose', r: ['The great clockwork race is run every evening.', 'Not too much, and not too little.'] },
    'lamp-lighter': { t: 'The Lamp by the Blue Cottage', r: ['Somebody small has a new job in Griffinwood.', 'Look by the blue cottage, just as the sun goes down.'] },
    'a-lift-home': { t: 'When We Fit', r: ['Three teenagers in Lanternfall have been measuring themselves.', 'Ask Rumble for a lift. Hold on.'] },
    'in-a-teacup': { t: 'Somebody in the Teacup', r: ['One of the teacups on the Long Table is trembling.', 'Look over the rim.'] },
    'salt-please': { t: 'Just to the Left', r: ['An arm comes down out of the sky, and pats about, and never quite finds it.', 'Give it a push.'] },
    'butter-slide': { t: 'Shiny for Days', r: ['Somebody has cut steps in the butter.', 'There is only one good way down.'] },
    'across-the-milk': { t: 'No Use Crying', r: ['There is a lake on the tablecloth, and a small boat.', 'Go about.'] },
    'dew-upside-down': { t: 'Everything Is in It', r: ['Two dewdrops in the Tall Garden have the whole world in them.', 'Lean in.'] },
    'rain-on-request': { t: 'A Lever Marked RAIN', r: ['The watering can has a door, and a staircase.', 'There is a lever at the top.'] },
    'birds-in-him': { t: 'Bracken Pushed', r: ['Grandfather Cairn has trees on him, with birds in.', 'He does not mind if you climb up. Ask three times.'] },
    'bookworm': { t: 'At a Good Bit', r: ['One of the big books on the table has a door in its spine.', 'Do not disturb the librarian. Well. Only a little.'] },
    'gentle-top': { t: 'A Tune You Did Not Know', r: ['There is a spinning top in the toy box, as big as a carousel.', 'Push the handle down with your whole self.'] },
    'marks-on-the-wall': { t: 'About Here, by Now, I Expect', r: ['Behind the small purple door is a room nobody has changed.', 'Look at the marks on the wall.'] },
    'dear-smudge': { t: 'Dear Smudge', r: ['He has written one letter a week.', 'Smudge cannot read yet. You can. Read him two.'] },
    'will-be-back': { t: 'Moss?', r: ['When you have found all four things, tell her.', 'Stand back.'] },
    'back-again': { t: 'BACK', r: ['A small green lantern in Lanternfall has a label on it.', 'Wick will want to change it.'] },
    'a-visit': { t: 'Tucked In', r: ['Most days, now, somebody comes to see the green.', 'Around the middle of the day. You will not miss them.'] },
    'the-other-woody': { t: 'Two of Them', r: ['Once she is home, look on the shelf in the toy box again.', 'There used to be one.'] },
    'who-is-asking': { t: 'Who’s Asking?', r: ['The last house on the Quay is empty, and the door is stuck.', 'Push. Be polite about it.'] },
    'duck-plates': { t: 'Lunch off the Roof', r: ['Three ducks are having lunch off something that is not a plate.', 'They would swap, for the good china.'] },
    'too-many-teaspoons': { t: 'Forty-One Teaspoons', r: ['Somebody is sitting on the chimney of the last house.', 'She would like something with a lid.'] },
    'hello-window': { t: 'HELLO', r: ['The windows of the last house have eleven years of salt on them.', 'Somebody has written on one. From the inside.'] },
    'squeaky-tune': { t: 'Leave That One', r: ['The floorboards on the Quay’s last house need nailing down.', 'All but one.'] },
    'somebody-home': { t: 'A Light in the Top Window', r: ['There is a lamp on the roof of the last house. It has not been lit for years.', 'Oil, and a wick, and then a match.'] },
    'bag-ending': { t: 'Bag-Ending', r: ['Whoever mends it may keep it.', 'Six jobs, in any order you like.'] },
    'first-sprout': { t: 'Two Green Elbows', r: ['Plant something in the garden at Bag-Ending.', 'Then go to bed. It works better if you do not watch.'] },
    'pick-of-the-bunch': { t: 'It Took Three Days', r: ['Things in your garden take about three days. Real ones.', 'Nothing in it ever minds waiting.'] },
    'for-next-door': { t: 'For Me?', r: ['You have more in your garden than you need.', 'Somebody on the Quay has not got a garden.'] },
    'bag-down': { t: 'What the Name Is For', r: ['There is a hook on the parlor wall, just the right height.', 'You have been carrying that all day.'] },
    'mortimer-shuffles': { t: 'MORTIMER GOES HERE', r: ['There is a chalk square on the parlor floor.', 'There is nothing in it.'] },
    'one-creak': { t: 'One for No, Two for Yes', r: ['Mortimer cannot talk. He can creak.', 'Ask him something.'] },
    'wallpaper-opinion': { t: 'Everyone’s a Critic', r: ['There are paint pots in the corner of the parlor.', 'Mortimer has opinions about wallpaper.'] },
    'down-the-back': { t: 'Fourpence, in Five Coins', r: ['Every armchair has treasure in it.', 'You just have to feel for it.'] },
    'kettle-knows': { t: 'It Always Knows', r: ['The parlor kettle will not boil when you ask it to.', 'It is waiting until somebody is on their way.'] },
    'knock-knock': { t: 'Knock, Knock, Knock', r: ['About once a day, somebody comes to Bag-Ending for tea.', 'Open the door.'] },
    'favorite-biscuit': { t: 'How Did You Know?', r: ['Everybody who comes to tea has a favorite biscuit.', 'They will tell you, if you listen to how they say it.'] },
    'very-large-guest': { t: 'He Did Not Like to Knock', r: ['When the biggest dragons can come and go, one of them comes to tea.', 'He will not fit through the door. Look at the window.'] },
    'round-window': { t: 'It Fits Exactly', r: ['There is a round window in the bedroom at Bag-Ending.', 'Look out of it. At night, for choice.'] },
    'under-the-bed': { t: 'Only Here for the Slippers', r: ['There is something under your bed.', 'It is all right. It is a bit shy.'] },
    'good-night': { t: 'Your Own Bed', r: ['It has been a long day.', 'It is exactly as soft as it looks.'] },
    'lamp-answered': { t: 'Once. Twice.', r: ['Put your hand in front of the lamp at Bag-Ending, and take it away.', 'Then watch the river.'] },
    'the-owners-postcard': { t: 'We Saw Your Lamp', r: ['Ned and Perpetua went to see the edge of the map.', 'They have written.'] },
    'ten-things': { t: 'A Very Good Start', r: ['The shelves in the lookout fill themselves up with things you have found, all over the world.', 'Come and look when there are ten.'] },
    'full-shelves': { t: 'No More Room', r: ['There are twenty-four spaces on the shelves in the lookout.', 'There is something out there for every one of them.'] },
    'new-griffin': { t: 'A Way of Looking Noble', r: ['It is not always Thane any more.', 'Say hello to whoever is on the statue.'] },
    'full-nests': { t: 'Only Waiting', r: ['The empty nests are not empty now.', 'Go back to the island where it began.'] },
    'mill-lane-tidied': { t: 'Yours, D. Loam, Foreman', r: ['Light the old town, and a rockfall is tidied.', 'Read the smaller note under the sign.'] },
    'wheel-turns': { t: 'As If It Had Never Stopped', r: ['Leaves, then gates, then a lever.', 'The order is carved over the mill door.'] },
    'about-now': { t: 'Exactly About Now', r: ['When the old wheel turns, a green roof appears by the fountain.', 'Ring for the train.'] },
    'fountain-below': { t: 'For Luck, When We Go Up', r: ['The old town\u2019s fountain has been dry three hundred years.', 'Turn the wheel, then go and look in.'] },
    'first-flour': { t: 'Bread That Has Not Happened Yet', r: ['Two great stones, a full hopper, and at last a river.', 'Give them three turns.'] },
    'paper-windmill': { t: 'Like Blowing on Soup', r: ['In the miller\u2019s house, a toy made for a wind nobody had felt.', 'You have some breath to spare.'] },
    'work-song': { t: 'The Other Half of the Song', r: ['Something under the garden knows half a tune.', 'Listen, listen, then hum it back.'] },
    'pickled-moonlight': { t: 'Picked Ripe', r: ['Every jar in the cellar has a label but one.', 'Lift the lid.'] },
    'guest-washing': { t: 'The Best Gap', r: ['Somebody from Highstring visits, now and then.', 'Tap her between the lamp posts.'] },
    'guest-sky': { t: 'It Goes All the Way Over', r: ['A mole who never leaves her burrow leaves it.', 'Tap her while she looks up.'] },
    'guest-paving': { t: 'Very Good Paving', r: ['A gatekeeper is not on holiday. He says so.', 'Tap him while he knocks on the ground.'] },
    'guest-sentence': { t: 'Worth the Wait', r: ['The eldest mushroom comes up to say something.', 'Tap him, and be patient.'] },
    'guest-umbrella': { t: 'How Do You Know When to Go In?', r: ['An umbrella maker visits a place where it does not rain.', 'Tap her while she holds out her hand.'] },
    'guest-cloud': { t: 'A Lovely Underneath', r: ['Even weather-keepers get a day off. She has had one.', 'Tap her while she looks at a cloud.'] },
    'founders-plaque': { t: 'Mind the Moles', r: ['After the fountain opens, something new stands beside it.', 'Read it, in the village square.'] },
    'toolroom-tally': { t: 'Until the Sky Is Kind', r: ['An old brick wall keeps count of something.', 'Read the tally to the very end.'] },
    'grounds-bowing-dummy': { t: 'He Has Standards', r: ['On the duelling lawn, a straw opponent', 'with very good manners.'] },
    'grounds-boomerang-spell': { t: 'Return to Sender', r: ['Throw away a practice spell.', 'Wait for it.'] },
    'grounds-coach-whistle': { t: 'Drill Pigeons', r: ['The coach has a spare whistle.', 'It calls the wrong sort of team.'] },
    'lake-endless-skip': { t: 'Since Tuesday', r: ['A flat stone thrown across the lake', 'that simply refuses to sink.'] },
    'lake-rowboat-row': { t: 'Whose Side Is It?', r: ['Two little boats tied up by the dock,', 'not speaking to each other. Loudly.'] },
    'boathouse-oar-names': { t: 'Every Oar a Grudge', r: ['In the boathouse, the oars on the wall', 'have names, and opinions about each other.'] },
    'rim-lake-grocery-eights': { t: 'Figure-Eight Groceries', r: ['On the frozen lake, someone skates in loops.', 'Read the loops: they are a list.'] },
    'rim-lake-waving-fish': { t: 'Wave First', r: ['Under the lake ice, a fish mid-wave.', 'It is only being polite. Go first.'] },
    'rim-aurora-snag': { t: 'Snagged', r: ['By night the sky hangs ribbons over the lake.', 'One of them is caught on a tree.'] },
    'rim-shrine-offering': { t: 'A Mitten on Loan', r: ['The fox has a shrine with a little bowl.', 'See what the frost folk leave there.'] },
    'rim-shrine-five-candles': { t: 'Reserved', r: ['One candle for every tail.', 'Come back when the fox has five.'] },
    'rim-obs-lens': { t: 'The Great Lens', r: ['Look once: a bird of green.', 'Look twice: your nose, quite seen.'] },
    'rim-obs-aurora-chart': { t: 'The Smug Forecast', r: ['Tonight is green, tomorrow too,', 'but tomorrow knows it, wouldn\'t you?'] },
    'rim-obs-star-ice': { t: 'Jars of Starlight', r: ['A star in ice, a cork on top;', 'do not shake it, do not stop.'] },
    'charms-floating-teacup': { t: 'The Stubborn Kettle', r: ['A teacup floats and will not pour,', 'on loan from a kettle sure it is more.'] },
    'charms-lesson-board': { t: 'Float Now, Lower Later', r: ['Today the lesson is how to rise;', 'tomorrow, how to come down. (Surprise.)'] },
    'charms-midnight-quill': { t: 'The Midnight Quill', r: ['When classes are out and the lamps burn low,', 'a quill writes notes to the staff. Go slow.'] },
    'beasts-feed-chart': { t: 'The Feeding Chart', r: ['Lettuce at three for the one with a tail;', 'the wisps are not hungry, just sad. (Do not fail.)'] },
    'beasts-welly-doorbell': { t: 'The Doorbell Boot', r: ['A boot in the straw has a bell and a door;', 'someone inside is finishing tea. (Wait. Do not pour.)'] },
    'beasts-snore-chorus': { t: 'Snore Chorus', r: ['After dark, in the straw, two sleepers hum;', 'the school song, slightly flat, is the tune that they strum.'] },
    'ember-toast-warmer': { t: 'The Eternal Toast', r: ['An antler rack holds four slices, golden and bright,', 'not burnt, never cold. (Hint: Ember Hart, by the light.)'] },
    'ember-antler-socks': { t: 'The Fifth Pair', r: ['Five antler hooks, but four pairs hung to dry;', 'the fifth is on loan, and nobody asks why.'] },
    'tidewing-bottled-tide': { t: 'Bottled Tide', r: ['A little tide sloshes in glass on a shelf.', 'Do not shake it. (Lunch has broken itself.)'] },
    'tidewing-gull-sentry': { t: 'The Prefect Gull', r: ['On a brass perch stands a gull with a badge;', 'it outranks you. Stand straight. Do not nudge.'] }
  };
  // Fallbacks so the journal always lists all 38 even if index.html has not added every egg yet.
  var FALLBACK = [
    { id: 'forest-snail-tower', room: 'forest', label: 'The Ruinback Snail\'s tiny tower with every window lit and a flag flying. Somebody very small lives up there.' },
    { id: 'forest-sentinel-cap', room: 'forest', label: 'An Acorn Sentinel who saluted so keenly that his cap fell over his eyes. He is still on duty.' },
    { id: 'forest-hushling-sneeze', room: 'forest', label: 'A Hushling, mid-sneeze. It had just told you to be quiet.' },
    { id: 'forest-stone-nose', room: 'forest', label: 'The fallen stone head in the Old Wood, after you booped its nose. It had expected a better question.' },
    { id: 'forest-glade-pool', room: 'forest', label: 'The still pool in the hidden glade, which shows rather more than what is above it.' },
    { id: 'garden-warden-trim', room: 'sunken', label: 'The Moss Warden, trimmed into a perfect cube, blushing bright pink. It had not realised it was a hedge.' },
    { id: 'garden-newt-splash', room: 'sunken', label: 'The Fountain Newt, mid-dive, as the dry old fountain springs back to life around it.' },
    { id: 'garden-moth-lost', room: 'sunken', label: 'The Lantern Moth, halfway to the buried hall, spinning in a small circle. It has forgotten where it was going.' },
    { id: 'garden-statue-hat', room: 'sunken', label: 'The stone gardener\'s mossy hat, with a nest in it and a very small bird glaring out.' },
    { id: 'garden-hall-doormat', room: 'sunken', label: 'A doormat poking out of the earth in front of the buried hall. It says WELCOME, and, smaller, PLEASE DIG.' },
    { id: 'garden-fountain-wish', room: 'sunken', label: 'The full fountain, at night, with the moonlight wearing your face a tiny crown.' },
    { id: 'quay-maudie-fish-window', room: 'quay-maudie', label: 'Maudie\'s half-mended net, with a gap in it shaped exactly like a fish. She says it is a window.' },
    { id: 'quay-nettle-map', room: 'quay-nettle', label: 'Ottilie\'s map, PLACES I WILL GO, with HERE BE DUCKS written across the middle in enormous letters.' },
    { id: 'quay-brake-houdini-poster', room: 'quay-brake', label: 'A hand-drawn wanted poster for a hen named Houdini. The reward is one cuddle.' },
    { id: 'mill-sails-turn', room: 'hill', label: 'Applecross Mill, turning again: dormouse woken, four sails set, and the brake let off just as the breeze came.' },
    { id: 'orchard-blossom-swirl', room: 'hill', label: 'Old Pippin\'s spring blossom, swirling round you and settling into a big pink heart on the grass.' },
    { id: 'crow-polished-apple', room: 'hill', label: 'An apple from the Scrumping Crow, polished so bright you can see yourself in it, wearing a tiny crown.' },
    { id: 'hare-shadow-race', room: 'hill', label: 'The Hill Hare racing the shadows of the windmill sails at dusk. By its own count, it is winning.' },
    { id: 'harvest-moon', room: 'hill', label: 'A huge orange harvest moon sitting right on top of Applecross Hill, on an autumn night.' },
    { id: 'mill-cake-not-a-lie', room: 'mill', label: 'Mabel\'s recipe book: THE CAKE IS NOT A LIE. (It is in the oven.)' },
    { id: 'quay-cat-treaty', room: 'quay-cat', label: 'The treaty between the cat and the mice. Clause one: the cat is in charge. Clause two: see clause one.' },
    { id: 'blue-ocarina', room: 'cottage', label: 'A small blue clay ocarina on the mantel. It still remembers a lullaby or two.' },
    { id: 'big-sleepy-plush', room: 'cottage', label: 'A huge, round, sleepy plush blocking the bedroom corner. It will not move. It never moves.' },
    { id: 'talking-hat', room: 'hall', label: 'A dusty plum felt hat with a darned star patch, slumped on a stool. It mumbles house names when poked.' },
    { id: 'winged-golden-ball', room: 'hall', label: 'A tiny amber orb on moth-soft wings, zipping under the rafters. Caught it! Fifty points to you, probably.' },
    { id: 'cursed-tome', room: 'library', label: 'A moss-green book bound in chains, with brass teeth on its clasp. It rattles, snaps, and would very much like a stroke down the spine.' },
    { id: 'glowing-shard', room: 'library', label: 'A sliver of violet crystal floating under a glass dome. Collect a few more and something big might happen. Probably.' },
    { id: 'another-castle-note', room: 'royal', label: 'A folded note pinned to the chair beside the throne: "Sorry! The princess is visiting another castle this week."' },
    { id: 'suspicious-cake', room: 'royal', label: 'A perfect layered cake on the feast table, one candle lit, a tiny flag reading "Totally real." It is probably fine.' },
    { id: 'mushroom-stew', room: 'kitchen', label: 'A bubbling pot in the castle kitchen with a note: "Do not eat the glowing mushroom." (You will.)' },
    { id: 'bottled-message', label: 'A stoppered bottle bobbing at the foot of the south pier, with a note inside: "Hey! Listen... for the next boat."' },
    { id: 'acceptance-letters', room: 'owlery', label: 'A heap of identical sealed letters spilling out of the Owlery\u2019s letter rack, every one addressed to the same person: "You have been accepted. (Again. Please answer.)"' },
    { id: 'angry-hen', room: 'owlery', label: 'One very cross hen roosting among the owls, beside a sign: "Do NOT poke the hen." You poked the hen. She will remember this.' }
    ,{ id: 'retired-adventurer', room: 'dungeon', label: 'A tidy empty cell with a bedroll and a sign: "Gone fishing. Back never." A knee brace hangs on the wall with an arrow through it: "I used to be an adventurer like you... then I took an arrow to the knee."' },
    { id: 'dangerous-turnip', room: 'dungeon', label: 'A hooded old statue by a dungeon torch, holding out a sword, a turnip at his feet. Plaque: "It\u2019s dangerous to go alone! Take this."' },
    { id: 'watchful-lamp', label: 'A great fiery eye glows at the top of the tower. It is only the lamp. It is also, somehow, looking at you.' },
    { id: 'speak-friend-door', label: 'Carved above the arch: "Speak, friend, and enter." You said "melon." Nothing happened.' },
    { id: 'splashy-carp', label: 'A fish that flops with great enthusiasm and accomplishes absolutely nothing. Mighty on the inside.' },
    { id: 'ruin-hum-stone', label: 'It hums a tune you almost remember. The moss seems to nod along.' },
    { id: 'bottomless-pantry-jar', room: 'pantry', label: 'A jar labelled "Do not open: jam, probably." rattles. Its lid pops off, and a tiny voice asks, "Is it Tuesday?"' },
    { id: 'royal-pillow-fort', room: 'bedroom', label: 'A pillow fort on the royal bed. A sign: "Password required. The password is cake."' },
    { id: 'guest-welcome-mint', room: 'guestroom', label: 'A pillow mint wearing a tiny crown. Its card reads: "Royal guests only."' },
    { id: 'nan-lucky-knot', room: 'cottage-nan', label: 'A knot of rope on a driftwood plaque: "The knot that holds the whole isle together."' },
    { id: 'half-built-boat', room: 'cottage-boat', label: 'A three-masted ship in a bottle. It went in small. It has not stopped growing since.' },
    { id: 'lens-wink', room: 'lighthouse', label: 'The great lens in the lamp room. At night it winks once. An eye that sees all. Mostly boats.' },
    { id: 'portrait-snore', room: 'staircase', label: 'A wizard portrait above the gallery, snoring in his frame. Little Zzz drift out and bump into the ceiling.' },
    { id: 'stair-shuffle', room: 'staircase', label: 'A small loose stair that wanders the floor on its own. Poke it and it hops, looking guilty.' },
    { id: 'vault-moon-lock', room: 'dungeon-vault', label: 'A crescent-moon lock on the vault chest, with a small stag-shaped dent beside it. It was plainly waiting for something antlered.' },
    { id: 'vault-spare-key', room: 'dungeon-vault', label: 'A spare key on a nail in the vault, tagged SPARE. The note says it opens nothing. Sorry.' },
    { id: 'tower-bell-ding', room: 'royal-tower', label: 'A brass bell in the Royal Tower Lookout. A sign: "Ring once for fire. Twice for lunch. Three times for \'I have dropped the spyglass.\'"' },
    { id: 'tower-pigeon-sentry', room: 'royal-tower', label: 'Sergeant Crumb, a pigeon in a tiny brass cap, Chief Lookout of the Royal Tower. He salutes. The sky is present.' },
    { id: 'gate-portal-swirl', room: 'ruin', label: 'A swirling portal where the sealed door was. The little sign now reads: "Open. Mind the ice."' },
    { id: 'thornfox-puzzle-box', room: 'house-thornfox', label: 'A puzzle box on a Thornfox desk. Inside: a smaller puzzle box. Inside that: a note saying "The answer was the lid."' },
    { id: 'thornfox-burrow-door', room: 'house-thornfox', label: 'A tiny round door at the foot of the Thornfox wall, with a button-sized wreath and a note from a creature called Mouse.' },
    { id: 'starmoth-star-chart', room: 'house-starmoth', label: 'A star chart in the Starmoth dorm with a pin reading YOU ARE HERE stuck in the dark patch labelled "Not a star. Just the bed."' },
    { id: 'starmoth-lamp-moth', room: 'house-starmoth', label: 'A moth circling the Starmoth moth lamp, loudly inspecting the competition. It says: "Excuse me, that is MY lamp."' },
    { id: 'rim-thawed-teapot', room: 'rimeveil', label: 'Thawed out of the Great Rime: a teapot, still warm. A note on the lid says "Back in five minutes." The ice has opinions about how long ago that was.' },
    { id: 'rim-ice-griffinwood', room: 'rimeveil', label: 'An ice cube holding a perfect tiny Griffinwood: fountain, keep, even a speck on the pier fishing. The speck waves at you.' },
    { id: 'rim-do-not-lick', room: 'rimeveil', label: 'A frozen pole with a sign: "DO NOT LICK." Beneath it, a small, very specific, tongue-shaped lesson.' },
    { id: 'rim-mitten-colony', room: 'rimeveil', label: 'A heap of lost mittens, slowly rearranging itself. The tag reads: "Population: 14. We prefer pairs."' },
    { id: 'rim-hart-hoofprints', room: 'rimeveil', label: 'Frozen hoofprints that walk in a perfect circle, stop, and spell "THINKING" in the frost. Whoever made them is still at it.' },
    { id: 'rim-aurora-box', room: 'rimeveil', label: 'A mailbox: "AURORA COMPLAINTS. Closed, it is the aurora\'s night off." Inside, one very polite green note.' },
    { id: 'rim-gate-reflection', room: 'rimeveil', label: 'In the mirror-gate, your reflection steps through one second late, waves, and apologises to nobody in particular.' },
    { id: 'rim-inn-frozen-toast', room: 'rim-inn', label: 'Three travellers at the Hollow Hearth Inn, frozen mid-toast. A card: \'Cheers! (Mid-cheer. Please wait for the thaw.)\'' },
    { id: 'rim-inn-mitten-colony', room: 'rim-inn', label: 'A whole village of lost mittens on the inn\'s mantel. Sign: \'Mittenburrow. Pop. 41. Thumbs optional.\'' },
    { id: 'rim-room1-frost-pillow', room: 'rim-inn-room1', label: 'A warm dent in the Frost Garret\'s pillow, and a note: "Back in a minute. - The Draught."' },
    { id: 'rim-room1-window-frost', room: 'rim-inn-room1', label: 'The Garret window\'s frost, trying for three winters to spell "HELLO", rubbing itself out and starting again.' },
    { id: 'rim-room2-blanket-fort', room: 'rim-inn-room2', label: 'A blanket fort in the Snug. Sign: "KNOCK FIRST (ON THE BLANKET). PASSWORD REQUIRED." A small voice: "Close. Try again."' },
    { id: 'rim-room2-kettle-lullaby', room: 'rim-inn-room2', label: 'A kettle in the Snug that will not boil while anyone sleeps. It hums a lullaby, one note too flat.' },
    { id: 'rim-fox-tail-count', room: 'rimeveil', label: 'A snow fox who is very sure about how many tails it has. It counts them for you, twice, and gets a different answer the second time.' },
    { id: 'court-fountain-mutters', room: 'courtyard', label: 'The three-tier fountain in the Academy Courtyard mutters to itself. The groundskeeper has told it off for years.' },
    { id: 'court-lost-property', room: 'courtyard', label: 'A guard\'s helmet sits on a little stool by the courtyard gate, with a label: LOST PROPERTY (PLEASE CLAIM, IT IS DRAFTY).' },
    { id: 'court-sparrow-exams', room: 'courtyard', label: 'A sparrow on the courtyard study table marks the paper with its feet. Its answer to question five was "seeds".' },
    { id: 'common-ember-toast-plate', room: 'common-ember', label: 'Ember Hart common room toast plate: a card says TOAST OF THE DAY. It always says that.' },
    { id: 'common-ember-toast-clock', room: 'common-ember', label: 'An Ember Hart wall clock that tells you when it is toast o\'clock. It is.' },
    { id: 'common-tidewing-conch', room: 'common-tidewing', label: 'A conch on a Tidewing common room table that plays the sound of someone else\'s holiday.' },
    { id: 'common-tidewing-tide-chart', room: 'common-tidewing', label: 'A Tidewing tide chart. High tide is after lunch. Low tide is before lunch. The rest is guesswork.' },
    { id: 'common-thornfox-acorn-jar', room: 'common-thornfox', label: 'A jar of acorns marked SAVINGS in the Thornfox common room. The squirrels have a key.' },
    { id: 'common-thornfox-wanted-biscuit', room: 'common-thornfox', label: 'A Thornfox poster seeking the last biscuit. A pawprint has already signed for it.' },
    { id: 'common-starmoth-star-jar', room: 'common-starmoth', label: 'A jar of shy starlight on the Starmoth common room table. Do not open.' },
    { id: 'common-starmoth-orrery', room: 'common-starmoth', label: 'A Starmoth orrery with a moon that is always three minutes late.' },
    { id: 'clock-lost-minutes', room: 'dungeon-clock', label: 'Jars on a shelf in the Clockwork Vault labelled MINUTES (LOST). Some are labelled FOUND, and are empty.' },
    { id: 'clock-pendulum-thought', room: 'dungeon-clock', label: 'The great pendulum hesitates at the top of each swing, wondering if this is all.' },
    { id: 'clock-spare-hours', room: 'dungeon-clock', label: 'A cabinet of seven drawers, one empty. A note: "Tuesday has been borrowed."' },
    { id: 'clock-cog-fern', room: 'dungeon-clock', label: 'A potted fern with leaves of tiny gears. A tag: oil it, never wind it.' },
    { id: 'clock-guardian-key', room: 'dungeon-clock', label: 'Tickwick the clockwork warden winds down; tap him gently and a brass key turns up in his hand.' },
    { id: 'clock-mainspring', room: 'dungeon-clock', label: 'Behind the Mainspring Door: a golden coiled spring that has been waiting for exactly 3:15.' },
    { id: 'pir-wreck-bell', room: 'pirate', label: 'A ship\'s bell on a sunken wreck, still ringing the hour. Every hour. It is always wrong, and always very sure.' },
    { id: 'pir-wreck-figurehead', room: 'pirate', label: 'A wooden figurehead up to her neck in the sea, giving directions: "Left at the lighthouse. No, your OTHER left. No."' },
    { id: 'pir-bottle-letter', room: 'pirate', label: 'A message in a bottle: "Stranded. Weather lovely. Coconuts plentiful. Please do not rescue until Thursday."' },
    { id: 'pir-plank-sign', room: 'pirate', label: 'A sign by the jetty: "WALK THE PLANK". Underneath, smaller: "(optional, mind the step, towels provided)".' },
    { id: 'pir-x-marks-wrong', room: 'pirate', label: 'An X on the sand, dug up already. At the bottom of the hole, a note: "Not here. Signed, Management".' },
    { id: 'pir-nest-gull', room: 'pirate', label: 'In the crow\'s nest of a sunken wreck: a gull in an eyepatch, keeping watch. It has no idea what it is watching for.' },
    { id: 'pir-deck-tea-cannon', room: 'pirate-deck', label: 'One of the Purring Tempest\'s cannons is packed with tea leaves. The captain calls it "the morning broadside".' },
    { id: 'pir-deck-knitted-flag', room: 'pirate-deck', label: 'The ship\'s black flag, on closer look, is hand-knitted. The skull is a smiling cat. There is a pom-pom.' },
    { id: 'pir-cabin-five-sleeves', room: 'pirate-cabin', label: 'A half-finished sweater with five sleeves, one in each of five colours of yarn. "For walking between planes," says the tag. "Mostly gangplanes."' },
    { id: 'pir-cabin-mane-brush', room: 'pirate-cabin', label: 'A silver mane-brush by a small mirror, with a note in the captain\'s hand: "Fearsome. Majestic. Slightly frizzy."' },
    { id: 'pir-tavern-octopus-wins', room: 'pirate-tavern', label: 'At the arm-wrestling table in the Crooked Cutlass, the octopus is winning. Against six pirates. At once.' },
    { id: 'pir-tavern-shanty-board', room: 'pirate-tavern', label: 'The shanty request board. Top request: "Anything but THAT one again." Second: "THAT one again."' },
    { id: 'pir-cave-echo', room: 'pirate-cave', label: 'Call into Saltfang Grotto and the echo answers back, a little late and rather sarcastic.' },
    { id: 'pir-cave-treasure', room: 'pirate-cave', label: 'Bell, bird, bony grin: the chest opens. Inside, gold, and a note: "The real treasure was the sandwich we had on the way. It was a very good sandwich."' },
    { id: 'pir-lies-painted-moon', room: 'pirate-lighthouse', label: 'The Lighthouse of Lies has no lamp at all, just a lantern behind a board with a moon painted on it. A pretty good moon, to be fair.' },
    { id: 'pir-lies-logbook', room: 'pirate-lighthouse', label: 'The keeper\'s logbook: "Ships lured: 7. Ships apologised to: 7." Every apology is underlined twice.' },
    { id: 'runes-sulking-desk', room: 'class-runes', label: 'A rune-carved desk in Runes and Riddles that refuses to answer anything at all. Until you say please. Then it will not stop.' },
    { id: 'runes-chalk-riddle', room: 'class-runes', label: 'A riddle on the chalkboard. The answer is written underneath, upside down, in very small letters, so as not to spoil it.' },
    { id: 'runes-lost-vowel', room: 'class-runes', label: 'A vowel that escaped from a rune and is hiding behind the bookcase. It is an E. It is not coming back.' },
    { id: 'music-shy-tuba', room: 'class-music', label: 'A tuba in the Music Room that only plays when nobody is looking. You looked. It stopped. It is pretending to be a lamp.' },
    { id: 'music-metronome-nap', room: 'class-music', label: 'A metronome having a nap. Tick. Tock. Tick... ... tock. ... ... ... tick.' },
    { id: 'music-harp-hums', room: 'class-music', label: 'An enchanted harp that hums along to whatever you click. It knows all the words. There are no words.' },
    { id: 'green-grumpy-fern', room: 'greenhouse', label: 'A grumpy fern in the Glasshouse, curled up tight. A label on its pot: "Do not compliment. It makes it worse."' },
    { id: 'green-tomato-confession', room: 'greenhouse', label: 'A tomato on the potting bench confessing, at last, that it is technically a fruit. The cucumbers gasp.' },
    { id: 'green-weather-dome', room: 'greenhouse', label: 'A jar on the bench with its own tiny weather inside: one small cloud, raining on one very happy seedling.' },
    { id: 'maze-centre-sundial', room: 'hedge-maze', label: 'The heart of the hedge maze: a sundial that tells the time in excuses. Right now it is "five minutes, I promise".' },
    { id: 'maze-signpost-lies', room: 'hedge-maze', label: 'A signpost in the hedge maze with arrows pointing every possible way, each one labelled "THIS WAY (probably)".' },
    { id: 'maze-topiary-wink', room: 'hedge-maze', label: 'A topiary griffin clipped from the hedge. Watch it long enough and it winks. Once. Then denies everything.' },
    { id: 'study-globe-spin', room: 'tower-study', label: 'Spin the globe in the Tower Study and it always stops on the same place. That place is not on any map. It has a nice beach.' },
    { id: 'study-ladder-shelf', room: 'tower-study', label: 'The library ladder rolls along the shelves on its own and fetches a book nobody asked for. Today: "Ladders, and Why We Love Them".' },
    { id: 'quarters-tiny-crown', room: 'tower-quarters', label: 'A tiny crown on the bedpost of the four-poster in the Tower Quarters. It belongs to the bed.' },
    { id: 'quarters-guard-bear', room: 'tower-quarters', label: 'On the guard\'s cot by the stair: a teddy bear in a matching little helmet. On duty. Very brave.' },
    { id: 'cay-headstone-pun', room: 'cay', label: 'A truly terrible signpost on Mournwhistle Cay: "THIS WAY TO THE BEACH. ALSO THAT WAY. IT IS AN ISLAND." Wispwell painted it. He is very proud.' },
    { id: 'cay-hat-seeks-head', room: 'cay', label: 'A ghostly tricorne drifting about the Cay, peering under rocks. It is looking for its head. It has been looking since Tuesday, 1714.' },
    { id: 'cay-roarick-hides', room: 'cay', label: 'Captain Roarick, crouched behind the barrels on the Cay. "Tactical position. A captain never hides. He... waits. Small."' },
    { id: 'hulk-boo-mirror', room: 'cay-hulk', label: 'Ninefog\'s practice mirror in the Hollow Hulk. He goes "BOO!" The mirror says "BOO!" back. He faints. Every time.' },
    { id: 'hulk-snoring-chest', room: 'cay-hulk', label: 'A sea chest in the Hollow Hulk that snores. Grizelda says not to open it: "He has had a very long century."' },
    { id: 'home-hoot-teapot', room: 'owlery-home', label: 'An owl-shaped teapot in the keeper\'s cottage that hoots when you lift the lid. A gift from Grandmother Hoot, "as a joke, in an earlier century".' },
    { id: 'home-letter-sorter', room: 'owlery-home', label: 'A brass letter-sorting contraption that drops your letter down a chute marked "NOT FOR DRAGONS". Somewhere, a dragon is relieved.' },
    { id: 'quay-not-sinking', room: 'north', label: 'HMS Not Sinking, the laundry-tub warship on Griffinwood Quay, setting sail at last. Three taps and she goes. She comes back, too. Mostly.' },
    { id: 'quay-heron-blink', room: 'north', label: 'The heron on Griffinwood Quay, caught blinking at dusk. It then pretended it was a post all along.' },
    { id: 'quay-cat-in-charge', room: 'north', label: 'The cat in charge of the shut-up house on Griffinwood Quay, holding up a sign at night: "NO VISITORS".' },
    { id: 'quay-scarecrow-back', room: 'north', label: 'The Quay\'s scarecrow, back from his holiday in the autumn, wearing a souvenir hat with a seashell on it.' },
    { id: 'cellar-chocolate-coins', room: 'hulk-cellar', label: 'Grizelda\'s treasure hoard in the Sunken Cellar. The gold coins are chocolate. Several have bite marks. She has no lips. Nobody asks.' },
    { id: 'gear-teacup-conveyor', room: 'gearworks', label: 'On the Gearworks teacup conveyor, one cup carries a tiny clockwork mouse, riding round and round. It waves every lap.' },
    { id: 'gear-pell-windup', room: 'gearworks', label: 'Cogsworthy Pell bowed so politely he wound right down mid-bow. You wound him back up. He thanked you. Twice. Then wound down again.' },
    { id: 'clocks-tuesday-twice', room: 'stopped-clocks', label: 'In the Hall of Stopped Clocks: a clock showing the same Tuesday twice. Its label: "The Tuesday that happened twice. Nobody noticed. That is the problem."' },
    { id: 'clocks-cuckoo-strike', room: 'stopped-clocks', label: 'A cuckoo clock whose cuckoo is on strike, holding a tiny picket sign: "FAIR HOURS FOR FAIR BIRDS."' },
    { id: 'duchess-umbrella', room: 'village', label: 'Gully Brack holding a tiny umbrella over the Duchess on the village pier. It is still raining under it. Only under it.' },
    { id: 'rival-duck-figurehead', room: 'pirate', label: 'The Duchess\'s figurehead off Saltfang is a duck in a crown. It is soaking wet. It has never once been dry, and has made its peace with that.' },
    { id: 'rival-sock-cannonball', room: 'pirate', label: 'A cannonball made entirely of socks, lying on the Saltfang beach. The Duchess ran out of shot. Nobody has claimed the socks. Nobody wants to.' },
    { id: 'rival-scoreboard', room: 'pirate', label: 'The duel scoreboard on the Saltfang beach, corrected so often the chalk has given up: "TEMPEST: WINNING. DUCHESS: ALSO WINNING."' },
    { id: 'duchess-tea-bucket', room: 'duchess-deck', label: 'A whole tea set floating in a bucket of seawater on the Duchess\'s deck. "It keeps the tea at sea temperature. The correct temperature. For tea. At sea."' },
    { id: 'dive-octopus-helmet', room: 'dive-bow', label: 'Inside the sunken bow, an octopus has moved into an old brass diving helmet. It peers out at you. You, it seems, are the one in the strange outfit.' },
    { id: 'dive-left-boots', room: 'dive-stern', label: 'A treasure chest in the drowned cabin! Full of left boots. Forty-one of them. Somewhere, a whole crew is hopping.' },
    { id: 'stairs-upside-reader', room: 'staircase', label: 'A Starmoth student reading calmly on the underside of an upside-down flight. He dropped his book, and it fell UP.' },
    { id: 'barn-loft-cat', room: 'quay-barn', label: 'Moss, the barn\'s loft cat. Asked three times, she knocks a hay bale down onto Hollis, who says thank you.' },
    { id: 'barn-houdini-latch', room: 'quay-barn', label: 'Houdini\'s nest box, latch "broken", door open, box empty. A trail of tiny hen footprints goes straight up the wall.' },
    { id: 'shed-patient-spider', room: 'isle-boatshed', label: 'The very patient spider in the Brinehaven boat shed, who waved one leg and knitted you a tiny sign: "HI".' },
    { id: 'dive-octopus-ink', room: 'dive-stern', label: 'The shy Wreck Octopus in the sunken stern, who answered your third hello with a smiley face in ink.' },
    { id: 'velmarrow-postcard', room: 'village', label: 'A soggy postcard of Velmarrow that blew in through the West Gate after you: canals, towers and rain. "Wish you were here. (It is raining.)"' },
    { id: 'pell-lunch', room: 'road', label: 'Wendell Pell\'s lunchbox on Thistledown Way: a pie, then half a pie, then one crumb with a tiny flag that says LUNCH.' },
    { id: 'pim-jar-of-air', room: 'road', label: 'An IOU from Pim Everything for one jar of fresh air: "I.O.U. 40 RUPEES. (NO RUSH.)"' },
    { id: 'sorry-lot-biscuit', room: 'road', label: 'Robbed by the Sorry Lot, who found nothing, apologised, and gave you a biscuit and a note.' },
    { id: 'fernfox-fold', room: 'road', label: 'The fern on Thistledown Way that was really a Fern Fox.' },
    { id: 'mossback-scarecrow', room: 'road', label: 'The tiny scarecrow guarding the garden on the Mossback Tortoise\'s shell.' },
    { id: 'fort-ledger-names', room: 'fort-guardhouse', label: 'The Fort Thistlewatch ledger, with your name in it seven times, spelled seven different ways.' },
    { id: 'cactus-hat', room: 'flats', label: 'The cactus on the Sallow Flats that tipped its straw hat to you.' },
    { id: 'resting-stake', room: 'flats', label: 'A road stake lying down for a rest, that stood to attention when you nudged it.' },
    { id: 'drifters-strike', room: 'flats', label: 'The placard on a Dune Drifters horse: NO HAY NO WAY.' },
    { id: 'sandwhale-breach', room: 'flats', label: 'The Sand-Whale breaching out of the far dunes, once a day.' },
    { id: 'mirage-water', room: 'flats', label: 'The Mirage-Moth at noon, showing you a tall glass of cold water.' },
    { id: 'dustspur-weather-names', room: 'dustspur-stable', label: 'Corliss Dunn\'s barometer, and the name kept for the right foal: VERY DRY.' },
    { id: 'echo-politeness', room: 'mesa', label: 'The Echo Gang\'s third demand, echoed back up the canyon very politely.' },
    { id: 'goat-cloud', room: 'mesa', label: 'The Stormhorn Goat bopping a small cloud into a puff of rain.' },
    { id: 'rope-bridge-middle', room: 'mesa', label: 'The middle of the rope bridge, where the wind hums three notes.' },
    { id: 'sabra-opinions', room: 'mesa', label: 'Auntie Sabra\'s verdict on you, and the gold cup.' },
    { id: 'welcome-banner', room: 'mesa', label: 'The cable car to Velmarrow and its welcome banner, finished at last.' },
    { id: 'velmarrow-rain-jar', room: 'kettle-rock-caravan', label: 'A sealed jar of Velmarrow rain, still raining inside.' },
    { id: 'stake-owl-peek', room: 'flats', label: 'The Stake Owl bobbing hello, hello, hello from its front door at the foot of a road stake.' },
    { id: 'jackalope-dusk', room: 'flats', label: 'A Jackalope at dusk on the Sallow Flats, looking at you as if you were the strange one.' },
    { id: 'wyrmling-smoke-ring', room: 'mesa', label: 'The Ledge Wyrmling puffing a perfect smoke ring over the canyon, very proud of itself.' },
    { id: 'heron-tower', room: 'canal', label: 'The gold heron on the tallest tower in Velmarrow, catching one raindrop.' },
    { id: 'statue-wink', room: 'canal', label: 'The crowned stone face under the canal, winking at you in the evening.' },
    { id: 'dry-bridge-queue', room: 'canal', label: 'The front of the Dry Bridge queue, where it started raining under the roof.' },
    { id: 'noble-cloud', room: 'canal', label: 'Lord Mantle\'s own cloud, raining harder, and Lord Mantle thrilled.' },
    { id: 'fountain-rupee', room: 'canal', label: 'An IOU for one luck, from the heron fountain.' },
    { id: 'letter-for-you', room: 'velmarrow-post', label: 'A letter addressed to you, redirected nine times.' },
    { id: 'driest-cake', room: 'velmarrow-cake', label: 'The driest cake in Velmarrow, under its glass dome.' },
    { id: 'gondolier-song', room: 'velmarrow-guild', label: 'Fennimore\'s gondolier song, all the way through, badly and proudly.' },
    { id: 'tower-forwards', room: 'oldq', label: 'The backwards clock tower going forwards, just for a moment, and the whole square looking up.' },
    { id: 'gossip-arch', room: 'oldq', label: 'What the two neighbours over Lean Street said about you. Nice, and true.' },
    { id: 'regret-steps', room: 'oldq', label: 'The top of the Steps of Mild Regret, and remembering why you came.' },
    { id: 'lamp-chat', room: 'oldq', label: 'Nib the lamplighter, chatting so long the lamp went out.' },
    { id: 'cousin-letter', room: 'velmarrow-clocks', label: 'Cogsworthy\'s letter, and Tockwell\'s reply, written backwards. Regards to Tuesday.' },
    { id: 'raining-umbrella', room: 'velmarrow-umbrellas', label: 'The Homesick: an umbrella that rains on you, indoors.' },
    { id: 'drying-book', room: 'velmarrow-books', label: '"How to Stay Dry", the wettest book on the line.' },
    { id: 'rare-books', room: 'velmarrow-books-up', label: '"How to Stay Dry, Volume Two", kept under glass for a hundred years, and dripping wet.' },
    { id: 'wrong-bell', room: 'heights', label: 'The cathedral bells getting the tune right. Once.' },
    { id: 'gargoyle-umbrella', room: 'heights', label: 'A gargoyle keeping a tiny umbrella dry.' },
    { id: 'frog-chorus', room: 'heights', label: 'The Choir Frogs singing at the back of the noon procession.' },
    { id: 'rose-window', room: 'heights', label: 'A heron of coloured light on the wet square, at dusk.' },
    { id: 'choir-finish', room: 'velmarrow-nave', label: 'The Damp Choir finishing a song, for the first time in eleven years.' },
    { id: 'smallest-bell', room: 'velmarrow-belltower', label: 'The smallest bell, which only rings for cats.' },
    { id: 'overdue-book', room: 'velmarrow-archives', label: 'A book three hundred years overdue, and an IOU for one rupee.' },
    { id: 'stilt-late', room: 'crown', label: 'Corporal Stilt, half a step behind in the changing of the guard.' },
    { id: 'topiary-duck', room: 'crown', label: 'A topiary duck in a crown, dripping from the bill.' },
    { id: 'dry-fountain', room: 'crown', label: 'The royal fountain that has never been switched on.' },
    { id: 'maze-centre', room: 'crown', label: 'The middle of the hedge maze: "WELL DONE. YOU ARE STILL WET."' },
    { id: 'balcony-wave', room: 'crown', label: 'The Duchess\'s royal wave from her balcony.' },
    { id: 'throne-towel', room: 'crown-throne', label: 'A towel on a silver tray, for sitting on the throne.' },
    { id: 'portrait-cloud', room: 'crown-gallery', label: 'A painted cloud that wanders from portrait to portrait.' },
    { id: 'sock-ledger', room: 'crown-study', label: 'The accounts: "SOCKS (FOR CANNON): 400 PAIRS."' },
    { id: 'telescope-pier', room: 'crown-balcony', label: 'Her other hat, on a bollard at Griffinwood pier, through the telescope.' },
    { id: 'sunken-wink', room: 'sunken', label: 'The stone face under the water, winking.' },
    { id: 'door-on-water', room: 'sunken', label: 'Mrs Pennywhistle, rowing out of her front door to say hello.' },
    { id: 'passage-under', room: 'sunken', label: 'The shop of LOST UMBRELLAS, under the little bridge.' },
    { id: 'diver-wave', room: 'sunken', label: 'Marigold\'s bubbles, rising in the shape of a wave.' },
    { id: 'level-gauge', room: 'sunken', label: 'Hob\'s gauge: "HERE. ALWAYS."' },
    { id: 'level-bubble', room: 'sunken-mechanism', label: 'A spirit level, perfectly centred for three hundred years.' },
    { id: 'bells-hum', room: 'sunken-bells', label: 'The bells under the city, humming the tower tune.' },
    { id: 'ferry-timetable', room: 'sunken-ferryhouse', label: '"Departs: whenever. Arrives: eventually. Rain: included."' },
    { id: 'hat-goats', room: 'mossback', label: 'The Hat Goats on their boulder, wearing everyone\'s hats.' },
    { id: 'mossback-boulder', room: 'mossback', label: 'The boulder in the lake that blinked.' },
    { id: 'skate-figure', room: 'mossback', label: 'Orvald\'s very slow, perfect figure eight on the ice.' },
    { id: 'star-rock', room: 'mossback', label: 'Tumble\'s star rock (a very nice pebble).' },
    { id: 'guest-book', room: 'north-lodge', label: 'The lodge guest book, signed by goats.' },
    { id: 'seventh-pancake', room: 'north-kitchen', label: '"That\'s your seventh. Have an eighth."' },
    { id: 'boot-catch', room: 'north-fishhut', label: 'Ferris\'s prize catch: a boot, with a fish living in it.' },
    { id: 'goat-roll-call', room: 'bellmeadow', label: 'Ambrose finishes his count: forty! (Minus three.)' },
    { id: 'marmot-pretend', room: 'bellmeadow', label: 'The marmot who never whistled. (It whistled.)' },
    { id: 'meadow-crown', room: 'bellmeadow', label: 'The daisy chain for the goat who wins.' },
    { id: 'song-sheet', room: 'bell-bothy', label: 'Verse forty-one: the one that got away, in a hat.' },
    { id: 'goat-kettle', room: 'bell-bothy', label: 'The kettle that bleats.' },
    { id: 'sorry-rocks', room: 'corkscrew', label: 'A full apology from three rocks.' },
    { id: 'otter-slide', room: 'corkscrew', label: 'The otter who slides down the waterfall.' },
    { id: 'dwarf-nod', room: 'corkscrew', label: 'A nod from Brannoc Flintbeard.' },
    { id: 'lift-bell', room: 'cork-winch', label: 'Third ride up the lift. Regular!' },
    { id: 'winch-log', room: 'cork-winch', label: '"Raised: 1 walker. Seemed nice."' },
    { id: 'beard-compliment', room: 'corkscrew', label: '"...It IS a good beard."' },
    { id: 'theory-board', room: 'gatehall', label: 'Every theory on the theory board.' },
    { id: 'gatekeeper-halt', room: 'gatehall', label: 'HALT! (twice, and an argument)' },
    { id: 'colder-lantern', room: 'gatehall', label: 'A lantern like yours, only colder.' },
    { id: 'coracle-spin', room: 'gatehall', label: 'The coracle that goes round in circles.' },
    { id: 'stern-notice', room: 'hold-guesthouse', label: 'Rule eleven of the guest house.' },
    { id: 'forty-years', room: 'hold-gatelodge', label: '"BEST FRIEND: 1." Twice.' },
    { id: 'lantern-mark', room: 'hold-lanterns', label: 'The old maker\'s mark on your lantern.' },
    { id: 'they-agreed', room: 'gatehall', label: 'Dorrit and Hamm agreed. Once.' },
    { id: 'cart-loop', room: 'deeps', label: 'Three times round the rail loop.' },
    { id: 'blue-fire', room: 'deeps', label: 'The forge burning blue at night.' },
    { id: 'crystal-echo', room: 'deeps', label: 'The crystal hummed back.' },
    { id: 'anvil-song', room: 'deeps-forge', label: 'The anvil\'s lullaby.' },
    { id: 'salamander-nap', room: 'deeps-forge', label: 'The salamander asleep in the coals.' },
    { id: 'cart-names', room: 'deeps-depot', label: 'Carts GONE IN HATS.' },
    { id: 'hundred-bowls', room: 'deeps-kitchen', label: 'Ninety-nine bowls and a tiny gold one.' },
    { id: 'flue-permission', room: 'deeps', label: 'Ingrid let you up the Old Flue. Quietly.' },
    { id: 'star-home', room: 'star', label: 'The Falling Star went home.' },
    { id: 'watch-rota', room: 'star', label: 'Tumble (if allowed). ALLOWED.' },
    { id: 'warm-bowl', room: 'star', label: 'A very small amount of stew.' },
    { id: 'oldest-chart', room: 'star-observatory', label: 'The gap in the sky.' },
    { id: 'watch-log', room: 'star-watch', label: '"Slept well. Snored a bit."' },
    { id: 'new-star', room: 'village', label: 'The new star over Griffinwood.' },
    { id: 'star-visit', room: 'village', label: 'A visit from a small warm light.' },
    { id: 'forty-goats', room: 'bellmeadow', label: 'Forty goats! Even the hats.' },
    { id: 'bucket-ride', room: 'crossways', label: 'Down the well in the bucket.' },
    { id: 'loose-flagstone', room: 'crossways', label: 'The loose flagstone in the vault.' },
    { id: 'swinging-bookcase', room: 'crossways', label: 'The bookcase that swings.' },
    { id: 'all-three-ways', room: 'crossways', label: 'All three ways down found.' },
    { id: 'organised-worms', room: 'crossways', label: 'Worms, but organised.' },
    { id: 'tunnel-theories', room: 'crossways', label: 'Every theory on the board.' },
    { id: 'lost-property', room: 'under-station', label: 'The lost property shelf.' },
    { id: 'extra-cup', room: 'under-teaburrow', label: 'One cup too many.' },
    { id: 'toolroom-tally', room: 'under-toolroom', label: 'The tally wall: UP!' },
    { id: 'founders-toast', room: 'founders', label: 'A toast to the founders.' },
    { id: 'owl-hour', room: 'founders', label: 'The founders\' owl, on the hour.' },
    { id: 'old-map', room: 'found-archive', label: 'The fountain is a door.' },
    { id: 'going-up-feast', room: 'found-feast', label: 'Breakfast in the sun.' },
    { id: 'up-into-the-light', room: 'found-gate', label: 'Up into the light.' },
    { id: 'gold-feather', room: 'emberdown', label: 'A gold feather that points east.' },
    { id: 'boat-named', room: 'emberdown', label: 'Your boat, with her name on, slightly downhill.' },
    { id: 'spare-crown', room: 'emberdown', label: 'The King\'s spare crown, very happy where it is.' },
    { id: 'teaspoon-nest', room: 'emberdown', label: 'Every lost teaspoon in the world.' },
    { id: 'round-door', room: 'emberdown', label: 'The dragons\' round door, rolled aside.' },
    { id: 'dragon-pillow', room: 'ember-hoard', label: 'A lie-down in a dragon\'s bed. Still warm.' },
    { id: 'shell-teacups', room: 'ember-hollow', label: 'A very small eggshell marked T.' },
    { id: 'highest-nest', room: 'ember-high', label: 'Green mountains, from the highest nest.' },
    { id: 'bridge-mender', room: 'windsteps', label: 'Three rope bridges, whole again.' },
    { id: 'kite-maker', room: 'wind-loft', label: 'Your own kite.' },
    { id: 'sock-tail', room: 'wind-loft', label: 'A kite with a tail of socks.' },
    { id: 'yak-sneeze', room: 'wind-door', label: 'The loudest sneeze in the Sunrise Isles.' },
    { id: 'three-stories', room: 'windsteps', label: 'Three stories, one true thing.' },
    { id: 'ginkgo-tail', room: 'wind-teahouse', label: 'Ginkgo, found.' },
    { id: 'not-a-kite', room: 'windsteps', label: 'A paper moth among the kites.' },
    { id: 'old-perch', room: 'windsteps', label: 'A stone seat, facing home.' },
    { id: 'home-kite', room: 'emberdown', label: 'Your kite, over your village.' },
    { id: 'great-kite', room: 'windsteps', label: 'Your kite, the size of a house.' },
    { id: 'first-flight', room: 'highsteps', label: 'Up through the cloud.' },
    { id: 'very-big-door', room: 'highsteps', label: 'Three polite knocks.' },
    { id: 'mizzle-tales', room: 'highsteps', label: 'Everything Mizzle had saved up to say.' },
    { id: 'rain-at-home', room: 'high-engine', label: 'Rain on Griffinwood. That was you.' },
    { id: 'diary-day-one', room: 'high-corner', label: 'The first page of forty years.' },
    { id: 'cloud-trout', room: 'highsteps', label: 'A cloud trout, mostly.' },
    { id: 'four-perches', room: 'highsteps', label: 'Sun, rain, fog and wind.' },
    { id: 'gold-gap', room: 'highsteps', label: 'A gold light on the highest peak.' },
    { id: 'fetched', room: 'aerie', label: 'Fetched, by somebody who was only passing.' },
    { id: 'under-thane', room: 'aerie', label: 'What Old Thane was sitting on.' },
    { id: 'pie-tile', room: 'aerie-kitchen', label: 'A gold tile, in a pie.' },
    { id: 'packed-already', room: 'aerie-nursery', label: 'A very small suitcase.' },
    { id: 'safe-safe-safe', room: 'aerie', label: 'The end of the list.' },
    { id: 'the-rota', room: 'aerie-hall', label: 'Everybody gets a turn.' },
    { id: 'small-chair', room: 'aerie-hall', label: 'The chair that was kept for you.' },
    { id: 'flypast', room: 'aerie', label: 'Five griffins at sunset.' },
    { id: 'new-griffin', room: 'aerie', label: 'Somebody new on the statue.' },
    { id: 'smudge-down', room: 'smudge', label: 'He came down off the roof.' },
    { id: 'moss-packed', room: 'smudge', label: 'Everything in the bag.' },
    { id: 'not-a-shawl', room: 'embermarch', label: 'It was never a shawl.' },
    { id: 'leaning-hill', room: 'embermarch', label: 'A hill that leaned back.' },
    { id: 'hill-turns-over', room: 'embermarch', label: 'A hill, turning over.' },
    { id: 'a-comb-over', room: 'embermarch', label: 'One long stroke.' },
    { id: 'his-own-size', room: 'embermarch', label: 'Three smoke rings back.' },
    { id: 'tea-thimble', room: 'march-scale', label: 'A thimble of tea.' },
    { id: 'just-in-case', room: 'march-kitchen', label: 'A very good pancake.' },
    { id: 'under-the-wing', room: 'march-hill', label: 'Under the wing.' },
    { id: 'combed-grass', room: 'embermarch', label: 'Out of the pipe.' },
    { id: 'better-hat', room: 'highpools', label: 'He has a tea cosy now.' },
    { id: 'un-pile', room: 'highpools', label: 'Un-piled.' },
    { id: 'sponge-pop', room: 'highpools', label: 'POP.' },
    { id: 'good-long-soak', room: 'highpools', label: 'You let the leaf go by.' },
    { id: 'first-flame', room: 'lantern-boiler', label: 'Smudge’s first flame.' },
    { id: 'giant-duck', room: 'lantern-bath', label: 'It squeaked for some time.' },
    { id: 'own-lantern', room: 'lantern-maker', label: 'Yours.' },
    { id: 'cool-teens', room: 'lanternfall', label: 'CRASH. "I meant to do that."' },
    { id: 'toasted-something', room: 'lanternfall', label: 'Toasted.' },
    { id: 'fortune-yesterday', room: 'lanternfall', label: 'She saw breakfast.' },
    { id: 'hook-a-duck', room: 'lanternfall', label: 'Hooked.' },
    { id: 'right-mask', room: 'lanternfall', label: 'Three out of three.' },
    { id: 'lantern-tune', room: 'lanternfall', label: 'The whole tune.' },
    { id: 'wind-up-win', room: 'lanternfall', label: 'By a nose.' },
    { id: 'lamp-lighter', room: 'smudge', label: 'Lit by Smudge.' },
    { id: 'a-lift-home', room: 'longtable', label: 'Rumble fits now.' },
    { id: 'in-a-teacup', room: 'longtable', label: 'In a teacup.' },
    { id: 'salt-please', room: 'longtable', label: 'He found the salt.' },
    { id: 'butter-slide', room: 'longtable', label: 'WHEEEE.' },
    { id: 'across-the-milk', room: 'longtable', label: 'Land ho.' },
    { id: 'dew-upside-down', room: 'tallgarden', label: 'The whole world, the other way up.' },
    { id: 'rain-on-request', room: 'tallgarden', label: 'For exactly one minute.' },
    { id: 'birds-in-him', room: 'tallgarden', label: 'A bench with two names on it.' },
    { id: 'bookworm', room: 'big-book', label: 'He was at a good bit.' },
    { id: 'gentle-top', room: 'big-toybox', label: 'It hummed.' },
    { id: 'marks-on-the-wall', room: 'big-mossroom', label: 'About here, by now.' },
    { id: 'dear-smudge', room: 'big-letters', label: 'Again, says his whole face.' },
    { id: 'will-be-back', room: 'longtable', label: 'They kept her place.' },
    { id: 'back-again', room: 'lantern-maker', label: 'BACK.' },
    { id: 'a-visit', room: 'smudge', label: 'Come to see the tulips.' },
    { id: 'the-other-woody', room: 'big-toybox', label: 'Side by side.' },
    { id: 'who-is-asking', room: 'north', label: 'He wanted to know who was asking.' },
    { id: 'duck-plates', room: 'north', label: 'Fair’s fair.' },
    { id: 'too-many-teaspoons', room: 'north', label: 'It’s the lid.' },
    { id: 'hello-window', room: 'north', label: 'HELLO back.' },
    { id: 'squeaky-tune', room: 'north', label: 'Squeak-a-deek.' },
    { id: 'somebody-home', room: 'north', label: 'Somebody lives here.' },
    { id: 'bag-ending', room: 'north', label: 'Home.' },
    { id: 'first-sprout', room: 'north', label: 'It came up!' },
    { id: 'pick-of-the-bunch', room: 'north', label: 'Grown by you.' },
    { id: 'for-next-door', room: 'north', label: 'She had to find a vase.' },
    { id: 'bag-down', room: 'home-parlor', label: 'Ahhh.' },
    { id: 'mortimer-shuffles', room: 'home-parlor', label: 'He does not.' },
    { id: 'one-creak', room: 'home-parlor', label: 'Creak, creak.' },
    { id: 'wallpaper-opinion', room: 'home-parlor', label: 'He will get used to it.' },
    { id: 'down-the-back', room: 'home-parlor', label: 'And half a biscuit.' },
    { id: 'kettle-knows', room: 'home-parlor', label: 'Better find a cup.' },
    { id: 'knock-knock', room: 'home-parlor', label: 'Come in, come in!' },
    { id: 'favorite-biscuit', room: 'home-parlor', label: 'You were listening.' },
    { id: 'very-large-guest', room: 'home-parlor', label: 'THANK YOU FOR HAVING ME.' },
    { id: 'round-window', room: 'home-bedroom', label: 'Somebody measured.' },
    { id: 'under-the-bed', room: 'home-bedroom', label: 'Evening.' },
    { id: 'good-night', room: 'home-bedroom', label: 'Good night.' },
    { id: 'lamp-answered', room: 'home-lookout', label: 'You never found out who.' },
    { id: 'the-owners-postcard', room: 'home-lookout', label: 'THANK YOU.' },
    { id: 'ten-things', room: 'home-lookout', label: 'You remember all of them.' },
    { id: 'full-shelves', room: 'home-lookout', label: 'You will need another shelf.' },
    { id: 'full-nests', room: 'emberdown', label: 'Three warm eggs.' },
    { id: 'mill-lane-tidied', room: 'milllane', label: 'The foreman\'s apology to the rocks.' },
    { id: 'wheel-turns', room: 'milllane', label: 'The founders\' wheel, turning again.' },
    { id: 'fountain-below', room: 'oldstreets', label: 'The old town\'s fountain, running.' },
    { id: 'first-flour', room: 'old-mill', label: 'The first flour in three hundred years.' },
    { id: 'paper-windmill', room: 'old-miller', label: 'The paper windmill, whirring.' },
    { id: 'work-song', room: 'garden-cellar', label: 'Both halves of the miller\'s work song.' },
    { id: 'pickled-moonlight', room: 'garden-cellar', label: 'One jar of moonlight, picked ripe.' },
    { id: 'about-now', room: 'village', label: 'The first train to Griffinwood Fountain, exactly about now.' },
    { id: 'guest-washing', room: 'visiting', label: 'Paprika, and two lamp posts.' },
    { id: 'guest-sky', room: 'visiting', label: 'Tuppence, looking up.' },
    { id: 'guest-paving', room: 'visiting', label: 'Hamm, inspecting the paving.' },
    { id: 'guest-sentence', room: 'visiting', label: 'Elder Morel\'s whole sentence.' },
    { id: 'guest-umbrella', room: 'visiting', label: 'Mabel, and no rain at all.' },
    { id: 'guest-cloud', room: 'visiting', label: 'Mizzle, underneath a cloud.' },
    { id: 'founders-plaque', room: 'founders', label: 'The plaque by the fountain.' },
    { id: 'every-lamp', room: 'oldstreets', label: 'Every lamp in the old town, lit.' },
    { id: 'hopscotch', room: 'oldstreets', label: 'The old hopscotch, without a wobble.' },
    { id: 'market-echo', room: 'oldstreets', label: 'The echo bat\'s market calls.' },
    { id: 'hall-doors', room: 'oldstreets', label: 'The doors of the Founders\' Hall.' },
    { id: 'oven-warm', room: 'old-bakery', label: 'The founders\' oven, warm again.' },
    { id: 'chalk-griffin', room: 'old-school', label: 'Your line on the old blackboard.' },
    { id: 'sprite-beds', room: 'old-lamps', label: 'A bed for whoever they meet.' },
    { id: 'first-train', room: 'glowcap', label: 'The first train east.' },
    { id: 'bouncy-cap', room: 'glowcap', label: 'Boing, on the gold glowcap.' },
    { id: 'puffball-sneeze', room: 'glowcap', label: 'A puffball sneeze.' },
    { id: 'bigcap-shuffles', room: 'glowcap', label: 'Old Bigcap shuffled aside.' },
    { id: 'slow-clock', room: 'glow-morel', label: 'The one tick of the day.' },
    { id: 'bath-snails', room: 'glow-bath', label: 'The snail race finish.' },
    { id: 'moonless-bloom', room: 'glow-garden', label: 'The moonless bloom.' },
    { id: 'grounds-bowing-dummy', room: 'practice-grounds', label: 'A straw training dummy on the Practice Grounds that bows politely before every duel. Please bow back. He has standards.' },
    { id: 'grounds-boomerang-spell', room: 'practice-grounds', label: 'A practice spell on the Practice Grounds that always comes back. It has been thrown away four hundred times.' },
    { id: 'grounds-coach-whistle', room: 'practice-grounds', label: 'Coach Thump\'s spare whistle. It does not summon students. It summons seven pigeons, ready for drills.' },
    { id: 'lake-endless-skip', room: 'student-lake', label: 'Gertrude, a skipping stone on the Student Lake. Thrown on Tuesday. Still skipping.' },
    { id: 'lake-rowboat-row', room: 'student-lake', label: 'Two rowboats moored either side of the dock, arguing about whose side of the lake it is.' },
    { id: 'boathouse-oar-names', room: 'boathouse', label: 'The oars in the Boathouse: every one has a name, and every name has a grudge.' },
    { id: 'rim-lake-grocery-eights', room: 'rimeveil', label: 'On the frozen lake, Granny Floe skates figure eights. Look closely: the tracks spell out her grocery list. "Milk. Eggs. More ice."' },
    { id: 'rim-lake-waving-fish', room: 'rimeveil', label: 'A fish frozen mid-wave under the lake ice. It waves back. It has been waiting all winter for somebody to wave first.' },
    { id: 'rim-aurora-snag', room: 'rimeveil', label: 'One ribbon of the aurora has snagged on a pine above the lake and is very embarrassed about it.' },
    { id: 'rim-shrine-offering', room: 'rimeveil', label: 'The fox shrine\'s offering bowl: one acorn, one mitten, and a note that says "for luck (and the mitten is a loan)".' },
    { id: 'rim-shrine-five-candles', room: 'rimeveil', label: 'Five candles burn in the fox shrine, one for every tail. The sixth niche has a sign: "Reserved."' },
    { id: 'rim-obs-lens', room: 'rim-observatory', label: 'The Great Ice Lens in the Aurora Observatory. Look through it and the aurora becomes a tiny green bird. Then your own nose.' },
    { id: 'rim-obs-aurora-chart', room: 'rim-observatory', label: 'The aurora forecast, scratched in ice: \'TOMORROW: green, but smug.\'' },
    { id: 'rim-obs-star-ice', room: 'rim-observatory', label: 'A shelf of jars, each holding ice with a trapped star in it. \'Do not shake. Do not lick. Do not tell the moths.\'' },
    { id: 'charms-floating-teacup', room: 'class-charms', label: 'A teacup hovering at eye level, patiently. It will not be poured, spilled or caught. A tag on its handle reads: "ON LOAN FROM A VERY STUBBORN KETTLE."' },
    { id: 'charms-lesson-board', room: 'class-charms', label: 'The board says "FLOAT" in big chalk, and underneath, smaller: "LOWER LATER". Today\'s lesson is Making Things Float. Tomorrow\'s lesson is Getting Them Down. Nobody has ever reached tomorrow.' },
    { id: 'charms-midnight-quill', room: 'class-charms', label: 'A quill writes by itself in the dark, in neat looping letters: "Dear Professor, the glimmers have again been told to go to bed. They have again declined." It dots the i, signs its name with a flourish, and tidies itself into the inkwell.' },
    { id: 'beasts-feed-chart', room: 'class-beasts', label: 'The feeding chart: "MOSS-WYRM: damp lettuce, three o\'clock. OWLET-CAT: mice, but ask first. SNOW-WISPS: do not feed. They are not hungry. They are just sad."' },
    { id: 'beasts-welly-doorbell', room: 'class-beasts', label: 'A green wellington boot, full of moss, with a very small door in the side and a bell pull. A label: "BELL IS FOR GUESTS. PLEASE WAIT. SOMEONE IS FINISHING THEIR TEA."' },
    { id: 'beasts-snore-chorus', room: 'class-beasts', label: 'The moss-wyrm snores low and long. The owlet-cat answers from the perch with a small, whistling snore. Together they almost have a tune. It is, unmistakably, the school song, slightly flat.' },
    { id: 'ember-toast-warmer', room: 'house-ember', label: 'An antler toasting rack, with four slices in it. Every slice is perfectly golden. Always. Nobody has seen one burn, or cool, or be eaten. The house calls this "house style".' },
    { id: 'ember-antler-socks', room: 'house-ember', label: 'Five antler hooks, four pairs of socks, and a note: "THE FIFTH PAIR IS ON LOAN TO THE MOON-STAG. DO NOT ASK." Nobody has ever counted five. It is always one short, and everybody agrees on that.' },
    { id: 'tidewing-bottled-tide', room: 'house-tidewing', label: 'A bottle with a tiny tide in it, sloshing in and out. The label: "DO NOT SHAKE. LUNCH BREAKS." Underneath, someone has added: "(it has. twice.)"' },
    { id: 'tidewing-gull-sentry', room: 'house-tidewing', label: 'A stuffed gull on a brass perch, wearing a prefect badge. It outranks you. The badge says so, and the gull says so with its eyes. You find yourself standing up straighter.' }
  ];

  // ------------------------------------------------------------------ Bestiary (22 creatures, 7 groups)
  var GROUPS = [['village', 'Village Folk'], ['garden', 'Garden & Castle'], ['lake', 'Lake & Shore'], ['skies', 'The Skies'], ['visitors', 'Visitors'], ['below', 'Down Below'], ['isle', 'Brinehaven'], ['rimeveil', 'The Rimeveil'], ['saltfang', 'Saltfang Key'], ['academy', 'The Academy'], ['cay', 'Mournwhistle Cay'], ['grounds', 'The Grounds'], ['clockwork', 'The Clockworks'], ['forest', 'The Old Wood'], ['sunken', 'The Sunken Garden'], ['home', 'Bag-Ending'], ['hill', 'Applecross Hill'], ['westroad', 'The West Road'], ['velmarrow', 'Velmarrow'], ['north', 'The Road North'], ['under', 'Underneath'], ['east', 'The Sunrise Isles'], ['march', 'Embermarch']];
  var CREATURES = [
    { id: 'garden-sprite', r: 'Common', g: 'village', n: 'Garden Sprite', l: 'Thumb-high leaf-folk who hop from bed to bed, tidying petals nobody asked them to tidy.', h: 'Busiest among the flowerbeds at dawn and dusk.' },
    { id: 'imp', r: 'Common', g: 'village', n: 'Pumpkin Imp', l: 'A brick-red rascal with a weakness for market pumpkins. Never caught, always guilty.', h: 'Keep an eye on the pumpkins at the market stall.' },
    { id: 'moth-fairies', r: 'Common \u00b7 dusk & night', g: 'village', n: 'Moth-Fairies', l: 'Dusty-winged fairies that waltz around lamplight and gossip in tiny hums.', h: 'Look to the lamps after dusk and through the night.' },
    { id: 'baby-dragon', r: 'Common', g: 'village', n: 'Rooftop Dragonling', l: 'Smudge. A kettle-sized dragon who naps on warm roof tiles and is very proud of his smoke rings.', h: 'Look up at the rooftops; it naps there most of the day.' },
    { id: 'water-sprites', r: 'Common', g: 'lake', n: 'Water Sprites', l: 'Skipping-stone spirits that bounce across the waves and giggle in ripples.', h: 'Common on the open water beyond the walls.' },
    { id: 'island-turtle', r: 'Rare', g: 'lake', n: 'Island Turtle', l: 'An ancient turtle with a little tree-island on its shell. The birds there pay no rent.', h: 'Rare: it drifts past on the lake only a few times a day.' },
    { id: 'lake-serpent', r: 'Rare', g: 'lake', n: 'Shy Lake Serpent', l: 'Only its coils ever show; the rest of it is far too bashful for company.', h: 'Rare: watch the open water for coils and a big splash.' },
    { id: 'owl-courier', r: 'Uncommon', g: 'skies', n: 'Owl Courier', l: 'A tufted grey owl with a tiny satchel, delivering letters to doorsteps, mostly on time.', h: 'Flies in a few times a day to drop letters at a door.' },
    { id: 'griffin', r: 'Rare', g: 'skies', n: 'Griffin', l: 'The village\u2019s namesake drops by now and then to sit proudly on its own statue.', h: 'Rare: it circles the sky, then lands on the griffin statue.' },
    { id: 'phoenix', r: 'Rare \u00b7 sunset only', g: 'skies', n: 'Sunset Phoenix', l: 'A firebird that crosses the sky only while the sun goes down, shedding embers that never land.', h: 'Rare, and only at sunset: look up around dusk.' },
    { id: 'elf-traveller', r: 'Visitor by boat', g: 'visitors', n: 'Elf Traveller', l: 'A quiet wayfarer in a leaf-green hood who comes to admire the old stonework.', h: 'Sometimes steps off a boat that ties up at the dock.' },
    { id: 'dwarf-merchant', r: 'Visitor by boat', g: 'visitors', n: 'Dwarf Merchant', l: 'Stout, braided and never without a pack of shiny wares. Haggles purely for fun.', h: 'Arrives on a docked boat and heads for the market.' },
    { id: 'wandering-wizard', r: 'Visitor by boat', g: 'visitors', n: 'Wandering Wizard', l: 'A roaming spell-scholar with a lantern-staff, forever \u201cjust passing through\u201d the Wizard Hall.', h: 'Arrives by boat now and then and makes for the castle.' }
  ];
  CREATURES.splice(4, 0,
    { id: 'mother-moss', r: 'Uncommon \u00b7 daytime', g: 'garden', n: 'Mother Moss', l: 'A moss-green dragon in a lilac shawl and tiny spectacles, and Smudge\u2019s mother. She stayed behind to mind the garden, and grows when she is delighted. She is easily delighted.', h: 'Uncommon: stroll the village gardens by day. She is easily made to grow with joy.' },
    { id: 'gargoyle-pebble', r: 'Common \u00b7 dusk to dawn', g: 'garden', n: 'Pebble the Gargoyle', l: 'Stone by day, a round-eyed sentry by night. He hops between castle ledges and waves at anyone who looks up.', h: 'Look up at the castle parapets, and again once dusk falls.' },
    { id: 'dewdrop-foal', r: 'Rare \u00b7 dawn only', g: 'garden', n: 'Dewdrop the Foal', l: 'A tiny shy unicorn foal with a dew-bead mane. She trots off at the first loud footstep.', h: 'Rare, and only at dawn: look among the flowerbeds, and tread softly.' },
    { id: 'moon-stag', r: 'Rare \u00b7 night only', g: 'garden', n: 'The Moon Stag', l: 'A pale stag whose antlers glow like lanterns. It keeps to the quiet lawns at the village edge, and never stays long.', h: 'Rare, and only at night: watch the dark lawns near the walls.' });
  CREATURES.push(
    { id: 'fluffikins', r: 'Dungeon \u00b7 boss', g: 'below', n: 'Fluffikins', l: 'A vast, round, three-headed hound who snores on a heap of gold and chew toys. Good boy. Do not wake him. Do not touch the harp.', h: 'Deep below the barracks, past the cells and across the bridge.' },
    { id: 'cellar-mimic', r: 'Dungeon \u00b7 sneaky', g: 'below', n: 'Cellar Mimic', l: 'A treasure chest with opinions, a tongue and a prankster\u2019s sense of timing. It only bites playfully. Mostly.', h: 'Not every chest in the dungeon is quite what it seems.' });
  CREATURES.push(
    { id: 'tide-crab', r: 'Common \u00b7 shoreline', g: 'isle', n: 'Tide Crab', l: 'A hermit crab in a borrowed shell and an even more borrowed hat. It tips the brim to every gull, and the gulls have long since stopped finding it funny.', h: 'Scuttles along the shingle on the far side of the water.' },
    { id: 'selkie-seal', r: 'Uncommon \u00b7 sunny rocks', g: 'isle', n: 'Selkie Seal', l: 'A sleek grey seal who sunbathes on the rocks and slips into the surf at the first footstep. Old folk say she is not always a seal. Old folk say a lot.', h: 'Look for a sunning shape on the rocks at the water\u2019s edge, and step softly.' },
    { id: 'ruin-wisp', r: 'Rare \u00b7 dusk & night', g: 'isle', n: 'Ruin Wisp', l: 'A little blue-green flame with no wick and no fear, drifting around the old stones. It hums when it thinks nobody is listening.', h: 'Rare, and only after dusk: watch the circle of old stones at the edge of the far shore.' });
  CREATURES.push(
    { id: 'rime-hart', r: 'Uncommon \u00b7 glass floes', g: 'rimeveil', n: 'Rime Hart', l: 'A frost-pale stag who grazes on the glass floes and leaves frozen hoofprints that, if you read them, seem to be thinking about something.', h: 'Look for it on the glassy floes of the Rimeveil, and for the prints it leaves.' },
    { id: 'glacier-whale', r: 'Rare \u00b7 frozen', g: 'rimeveil', n: 'Glacier Whale', l: 'A whale caught mid-leap in the ice. Click it and it wakes for a moment, blinks, and sinks back to its long sleep with a polite, glacial sigh.', h: 'Rare: the frozen whale in the Rimeveil waters. Give it a poke.' },
    { id: 'ice-moth', r: 'Common \u00b7 near lamps', g: 'rimeveil', n: 'Ice Moth', l: 'A moth with wings of thin frost that circles every lamp in the Rimeveil. It has never once caught a cold.', h: 'Look around the frost lamps in the Rimeveil.' },
    { id: 'snow-wisp', r: 'Uncommon \u00b7 follows you', g: 'rimeveil', n: 'Snow-wisp', l: 'A shy puff of drifting snow that follows the traveller who is not looking at it. The Beast-keeping wardens note: it is not hungry, just sad.', h: 'Wander the Rimeveil; it follows your cursor from a polite distance.' },
    { id: 'snow-kitsune', r: 'Rare \u00b7 shy', g: 'rimeveil', n: 'Frostbrush', l: 'A snow fox with a tail for every secret the Rimeveil has given up: three to begin with, and more as the realm opens up. It counts them when it thinks nobody is listening. It is wrong, very politely, every time.', h: 'Wander the Rimeveil and watch for a frost puff. It is shy: click it quickly, before it notices you noticing.' },
    { id: 'cog-beetle', r: 'Common \u00b7 Clockwork Vault', g: 'below', n: 'Cog Beetle', l: 'A beetle with a brass shell and a tiny mainspring. It winds itself by spinning in circles, which it considers a hobby.', h: 'Scuttling around the Clockwork Vault, level 3.' },
    { id: 'chime-wren', r: 'Uncommon \u00b7 Clockwork Vault', g: 'below', n: 'Chime Wren', l: 'A small bird with a bell in its chest that rings on roughly the hour. Roughly. It has been wrong since before the vault was shut.', h: 'Listen for a small bell in the Clockwork Vault.' },
    { id: 'sprocket-snail', r: 'Rare \u00b7 Clockwork Vault', g: 'below', n: 'Sprocket Snail', l: 'The fastest thing in the vault. It has just not started.', h: 'Slowly crossing the floor of the Clockwork Vault.' },
    { id: 'eyepatch-gull', r: 'Common \u00b7 Saltfang Key', g: 'saltfang', n: 'Eyepatch Gull', l: 'A gull that wears an eyepatch over a perfectly good eye, for the look. It perches on the wrecks and keeps watch, mostly for chips.', h: 'Perched on the shipwrecks around Saltfang Key.' },
    { id: 'wreck-octopus', r: 'Uncommon \u00b7 Saltfang Key', g: 'saltfang', n: 'Wreck Octopus', l: 'Lives in a sunken stern and has redecorated twice. Undefeated at arm-wrestling, which it considers a social sport.', h: 'Peeking out of a wreck off Saltfang Key.' },
    { id: 'lantern-crab', r: 'Rare \u00b7 Saltfang Key', g: 'saltfang', n: 'Lantern Crab', l: 'A crab that carries a tiny lantern along the rocks at night, trying to undo the lighthouse\'s lies one ship at a time.', h: 'On the lighthouse spit at Saltfang Key, after dark.' },
    { id: 'parrot-quartermaster', r: 'Uncommon \u00b7 the Purring Tempest', g: 'saltfang', n: 'Squawkins', l: 'The quartermaster of the Purring Tempest. Does all the books, in a ledger only he can read. Every column adds up to "crackers".', h: 'In the captain\'s cabin by day.' },
    { id: 'skate-hare', r: 'Uncommon \u00b7 Rimeveil lake', g: 'rimeveil', n: 'Skate Hare', l: 'A white hare that skates the frozen lake in long elegant curves and refuses to admit it ever falls over.', h: 'On the frozen lake in the Rimeveil.' },
    { id: 'rune-moth', r: 'Uncommon \u00b7 Runes and Riddles', g: 'academy', n: 'Rune Moth', l: 'A moth with glowing runes on its wings. It circles the rune ring at night, rearranging the letters into slightly ruder words.', h: 'In the Runes and Riddles classroom, after dark.' },
    { id: 'chord-cricket', r: 'Rare \u00b7 the Music Room', g: 'academy', n: 'Chord Cricket', l: 'A cricket that can play exactly one chord, perfectly. It waits all day for the right moment. The moment is usually 3 a.m.', h: 'In the Music Room at night.' },
    { id: 'glass-snail', r: 'Common \u00b7 the Glasshouse', g: 'academy', n: 'Glass Snail', l: 'A snail with a see-through shell, so you can see it has packed a tiny lunch. It climbs the greenhouse panes very slowly, admiring the view.', h: 'On the panes of the Glasshouse.' },
    { id: 'maze-hedgehog', r: 'Uncommon \u00b7 the Hedge Maze', g: 'academy', n: 'Maze-keeper Hedgehog', l: 'Keeps the hedge maze tidy at night and knows every shortcut. Will not tell you any of them. Will tell you about its cousin.', h: 'In the Hedge Maze at night.' },
    { id: 'wisp-crab', r: 'Uncommon \u00b7 Mournwhistle Cay', g: 'cay', n: 'Wisp Crab', l: 'A little crab that carries its own lantern on a stick, patrolling the tide line. It is not scared of ghosts. It is scared of Roarick.', h: 'On the tide line of Mournwhistle Cay.' },
    { id: 'coin-crab', r: 'Uncommon \u00b7 the Sunken Cellar', g: 'cay', n: 'Coin Crab', l: 'A crab wearing a gold coin as a hat. The coin is chocolate. The crab does not know. Please do not tell it.', h: 'In the puddles of the Sunken Cellar.' },
    { id: 'tick-beetle', r: 'Uncommon \u00b7 the Gearworks', g: 'clockwork', n: 'Tick Beetle', l: 'A beetle with a little clock face for a shell. It is always four minutes fast and very smug about it.', h: 'Among the cogs of the Gearworks.' },
    { id: 'cog-moth', r: 'Rare \u00b7 the Hall of Stopped Clocks', g: 'clockwork', n: 'Cog Moth', l: 'A moth with brass gear wings that flutters round clock lamps. It ticks instead of flapping.', h: 'Near the lamps in the Hall of Stopped Clocks.' },
    { id: 'boo-bat', r: 'Rare \u00b7 the Hollow Hulk', g: 'cay', n: 'Boo Bat', l: 'Pippet, a bat that says "boo" in a very small voice. Ninefog is taking lessons.', h: 'On the chandelier inside the Hollow Hulk.' },
    { id: 'lantern-eel', r: 'Rare \u00b7 the sunken wrecks', g: 'saltfang', n: 'Lantern Eel', l: 'Hangs in the dark inside the wrecks with a little light on its head, reading. Please do not tell it how the book ends.', h: 'Diving in the Saltfang wrecks, at night.' },
    { id: 'mossback-tortoise', r: 'Common \u00b7 Thistledown Way', g: 'westroad', n: 'Mossback Tortoise', l: 'A tortoise with a little garden growing on its shell: moss, two flowers, and a very small scarecrow. It has been on the road longer than the road.', h: 'Plodding along the verge of Thistledown Way.' },
    { id: 'fern-fox', r: 'Rare \u00b7 Thistledown Way', g: 'westroad', n: 'Fern Fox', l: 'A small red fox that folds itself up into a fern whenever anyone looks. It is a very good fern. It is a better fox.', h: 'Hiding as one of the ferns by the west road. A different one each day.' },
    { id: 'signpost-sparrow', r: 'Common \u00b7 Thistledown Way', g: 'westroad', n: 'Signpost Sparrow', l: 'A sparrow that turns the signpost arms round whenever nobody is looking. Responsible for most of the getting lost on the West Road.', h: 'Hopping between the milestone, the signpost and the barrier.' },
    { id: 'sand-whale', r: 'Rare \u00b7 The Sallow Flats', g: 'westroad', n: 'Sand-Whale', l: 'A great grey whale that swims through the dunes as if they were sea. You mostly see the fin. Once a day it breaches, gently, with a soft WHUMPH of sand.', h: 'A fin in the far dunes, north of the road on the Sallow Flats.' },
    { id: 'mirage-moth', r: 'Uncommon \u00b7 The Sallow Flats', g: 'westroad', n: 'Mirage-Moth', l: 'A pale moth with one pink spot and one blue. At noon it opens its wings and shows you a little picture of what you want most. Out here, it is always water.', h: 'Fluttering round the cactus in the hat.' },
    { id: 'tumble-hog', r: 'Common \u00b7 The Sallow Flats', g: 'westroad', n: 'Tumble-hog', l: 'A hedgehog that rolls about the flats pretending to be a tumbleweed. When it stops, it looks very embarrassed. Be kind and pretend you did not notice.', h: 'Rolling across the south of the Sallow Flats.' },
    { id: 'stormhorn-goat', r: 'Uncommon \u00b7 The Rumbleback Mesas', g: 'westroad', n: 'Stormhorn Goat', l: 'A white goat with curling horns that lives on top of a rock pillar and headbutts small clouds that come too close. It always wins.', h: 'On the tall rock pillar north of the road, on the east mesa.' },
    { id: 'kite-lizard', r: 'Uncommon \u00b7 The Rumbleback Mesas', g: 'westroad', n: 'Kite Lizard', l: 'A lizard with frills like a folded umbrella. When the wind is right it spreads them and sails across the canyon, steering with its tail.', h: 'On the rock pillars either side of the canyon. It crosses now and then.' },
    { id: 'thunder-snail', r: 'Rare \u00b7 The Rumbleback Mesas', g: 'westroad', n: 'Thunder-snail', l: 'A very small snail with a storm-grey shell that rumbles like distant thunder. You hear it long before you find it.', h: 'Near a big rock on the east mesa. Listen for it.' },
    { id: 'gorse-hare', r: 'Common \u00b7 Thistledown Way', g: 'westroad', n: 'Gorse Hare', l: 'A hare with ears like two gorse leaves, usually with a yellow flower caught on one. It sits so still in the gorse that the bees land on it, then bounds three bushes away before you hear it go.', h: 'In the gorse at the south-east of Thistledown Way.' },
    { id: 'pebble-newt', r: 'Uncommon \u00b7 Thistledown Way', g: 'westroad', n: 'Pebble Newt', l: 'A little orange newt with blue spots that suns itself on a creek stone. When you come close it slips into the water and becomes a pebble on the creek bed. You can tell which pebble. It blinks.', h: 'On a stone in the creek, south of the bridge.' },
    { id: 'stake-owl', r: 'Common \u00b7 The Sallow Flats', g: 'westroad', n: 'Stake Owl', l: 'A small round owl that lives in a hole at the foot of a road stake. The stake is its front door. It peeks out by day and sits out on the step all night.', h: 'By one of the road stakes, about halfway across the Flats.' },
    { id: 'jackalope', r: 'Rare \u00b7 The Sallow Flats', g: 'westroad', n: 'Jackalope', l: 'A desert hare with little branching antlers. Only ever seen at dusk, bounding along the far edge of the Flats, looking at you as if you are the strange one.', h: 'Along the far south edge of the Sallow Flats, at dusk only.' },
    { id: 'ledge-wyrmling', r: 'Rare \u00b7 The Rumbleback Mesas', g: 'westroad', n: 'Ledge Wyrmling', l: 'A tiny copper dragon, no bigger than a cat, that sleeps in the sun on the canyon rim. Wake it gently and it may puff a smoke ring. In the rain it hides under its own wing.', h: 'On the canyon rim on the west mesa, north of the bridge.' },
    { id: 'dust-bunny', r: 'Uncommon \u00b7 The Rumbleback Mesas', g: 'westroad', n: 'Dust Bunny', l: 'A bunny-shaped puff of red dust that rolls along behind the dust devils. It is made entirely of mesa. When it sneezes it is briefly two Dust Bunnies.', h: 'Following a dust devil across the east mesa, when there is no storm.' },
    { id: 'lantern-carp', r: 'Uncommon \u00b7 The Grand Canal', g: 'velmarrow', n: 'Lantern Carp', l: 'Golden fish that glow under the canals at night, so the water can see where it is going. They are the lights you see under the bridges after dark, and they are very friendly.', h: 'Under the Grand Canal, at night.' },
    { id: 'choir-frogs', r: 'Common \u00b7 The Grand Canal', g: 'velmarrow', n: 'Choir Frogs', l: 'Three frogs on the canal steps who sing in three parts: low, middle and slightly flat. They sing louder when it rains harder, which in Velmarrow is always.', h: 'On the steps of the west quay, south of the Heron Bridge.' },
    { id: 'spout-gull', r: 'Common \u00b7 The Grand Canal', g: 'velmarrow', n: 'Spout Gull', l: 'A gull that drinks only from the gargoyle spouts on the gutters, never from puddles, and looks at you as if you drink from puddles.', h: 'On a corner of the post office roof.' },
    { id: 'tick-pigeon', r: 'Common \u00b7 The Old Quarter', g: 'velmarrow', n: 'Tick Pigeons', l: 'Pigeons on the ledge of the backwards clock tower, who coo the hour the wrong way round: "Ooc. Ooc." They keep the tower\'s time, and its manners.', h: 'High on the clock tower in Crooked Square.' },
    { id: 'gutter-newt', r: 'Uncommon \u00b7 The Old Quarter', g: 'velmarrow', n: 'Gutter Newts', l: 'Tiny orange newts that ride the rainwater down the drainpipes, plop onto the cobbles and climb straight back up for another go.', h: 'On a drainpipe south of Crooked Square.' },
    { id: 'inkfish', r: 'Uncommon \u00b7 The Old Quarter', g: 'velmarrow', n: 'Inkfish', l: 'Small dark fish in the Ink Canal that leave a curly line on the water behind them, like handwriting. Sometimes it is a word. Usually it is "rain".', h: 'In the Ink Canal, by the bookshop.' },
    { id: 'spout-sparrow', r: 'Common \u00b7 Cathedral Heights', g: 'velmarrow', n: 'Spout Sparrow', l: 'Little brown sparrows that nest in the gargoyles\' mouths and take turns being poured out onto the roofs, then hop back in for another go.' },
    { id: 'staff-snail', r: 'Uncommon \u00b7 Cathedral Heights', g: 'velmarrow', n: 'Staff Snail', l: 'Leaves its silvery trail in five neat lines, like a music stave. Sometimes there are notes. It has been to rehearsals.' },
    { id: 'bell-moth', r: 'Uncommon \u00b7 Cathedral Heights', g: 'velmarrow', n: 'Bell Moth', l: 'Fuzzy pale moths that dance in circles round the belfry, faster whenever the bells ring, as if the bells were a lamp you could hear.' },
    { id: 'royal-koi', r: 'Uncommon \u00b7 The Crown', g: 'velmarrow', n: 'Royal Koi', l: 'Gold and purple fish in the palace moat. When the Duchess is home, they line up in the shape of a crown.' },
    { id: 'drizzle-peacock', r: 'Rare \u00b7 The Crown', g: 'velmarrow', n: 'Drizzle Peacock', l: 'Its tail is a fan of raindrops, each with a little blue eye of sky in it. It shows it off, then puts it away before anyone gets ideas.' },
    { id: 'moat-newt', r: 'Common \u00b7 The Crown', g: 'velmarrow', n: 'Moat Newt', l: 'Tiny orange newts on the palace bridge. During the changing of the guard they sit up very straight, at attention.' },
    { id: 'lamp-eel', r: 'Uncommon \u00b7 The Sunken Ward', g: 'velmarrow', n: 'Lamp Eel', l: 'Gentle glowing eels that nose the underwater lights about, so every drowned street has one. Very civic.' },
    { id: 'puddle-crab', r: 'Common \u00b7 The Sunken Ward', g: 'velmarrow', n: 'Puddle Crab', l: 'A crab no bigger than a button. Each one has a favourite rain puddle on the planks, and visits the others.' },
    { id: 'gauge-frog', r: 'Uncommon \u00b7 The Sunken Ward', g: 'velmarrow', n: 'Gauge Frog', l: 'A frog on every level gauge in the Ward, each one sitting at exactly the same height. They are very particular.' },
    { id: 'mossback', r: 'Rare \u00b7 Mossback Rise', g: 'north', n: 'The Mossback', l: 'A huge, shy, gentle lake creature with a mossy back like a little island. It is often mistaken for a boulder, and does not mind. One side of its moss has glowed since the star fell.' },
    { id: 'mirror-trout', r: 'Uncommon \u00b7 Mossback Rise', g: 'north', n: 'Mirror Trout', l: 'Trout whose scales show the sky above them, clouds and all. Very hard to catch. They see you coming.' },
    { id: 'cone-hopper', r: 'Common \u00b7 Mossback Rise', g: 'north', n: 'Cone Hopper', l: 'A frog that looks exactly like a pinecone until it hops. It thinks this is hilarious.' },
    { id: 'bell-bees', r: 'Common \u00b7 Bellmeadow', g: 'north', n: 'Bell-Flower Bees', l: 'Bees that give each bell-flower a little shake as they land, so the whole meadow chimes, very quietly, all summer long.' },
    { id: 'marmot-sentry', r: 'Common \u00b7 Bellmeadow', g: 'north', n: 'Marmot Sentry', l: 'Stands guard by its burrow and whistles at anything that moves. Will deny this. Will whistle again in a minute.' },
    { id: 'cloud-sheep', r: 'Rare \u00b7 Bellmeadow, at dawn', g: 'north', n: 'Cloud Sheep', l: 'Low dawn clouds that drift across the meadow and look exactly like sheep: woolly, four little legs, a face. They melt by breakfast. The shepherd counts them anyway.' },
    { id: 'ledge-swift', r: 'Common \u00b7 The Corkscrew', g: 'north', n: 'Ledge Swift', l: 'Nests in the cracks of the great cliff and never seems to land. Flies in little screaming gangs round the waterfall, for joy.' },
    { id: 'falls-otter', r: 'Uncommon \u00b7 The Corkscrew', g: 'north', n: 'Falls Otter', l: 'Comes down the waterfall on its back, paws folded, the whole height of the cliff. Then climbs all the way back up to do it again.' },
    { id: 'crag-lizard', r: 'Common \u00b7 The Corkscrew', g: 'north', n: 'Crag Lizard', l: 'Suns itself on warm rocks and slowly turns the colour of whatever rock it is on. Always a little behind.' },
    { id: 'glowfish', r: 'Uncommon \u00b7 The Gate Hall', g: 'north', n: 'Glowfish', l: 'Small fish of the hold\'s underground lake that glow softly in the dark. Always blue, every dwarf will tell you. Gold, since the night of the star.' },
    { id: 'hall-moth', r: 'Common \u00b7 The Gate Hall', g: 'north', n: 'Hall Moth', l: 'Pale moths that love lanterns, and live in a hall that is nothing but lanterns. They are very tired and very, very happy.' },
    { id: 'cave-cricket', r: 'Common \u00b7 The Gate Hall', g: 'north', n: 'Cave Cricket', l: 'Chirps in perfect time with the forge hammers far below. Nobody taught it. It just likes the beat.' },
    { id: 'forge-salamander', r: 'Rare \u00b7 The Forge Deeps', g: 'north', n: 'Forge-Salamander', l: 'A small lizard the colour of a coal, who sleeps in the forge\'s warmest bed and sighs little puffs of smoke. Has been sleeping better than ever since the star came.' },
    { id: 'ember-beetle', r: 'Common \u00b7 The Forge Deeps', g: 'north', n: 'Ember Beetle', l: 'A beetle that glows exactly like a coal and lands on anything warm. Lines up on the forge step at the end of the day.' },
    { id: 'crystal-snail', r: 'Uncommon \u00b7 The Forge Deeps', g: 'north', n: 'Crystal Snail', l: 'Carries a chip of blue crystal for a shell and leaves a glowing trail up the veins. In no hurry whatsoever.' },
    { id: 'glow-worm', r: 'Common \u00b7 Underneath', g: 'under', n: 'Glow-Worm', l: 'Hangs from the tunnel ceilings on a silk thread and glows a soft green. Hundreds together make what the moles call the night sky.', h: 'Look up, in the Crossways.' },
    { id: 'bookworm', r: 'Uncommon \u00b7 Underneath', g: 'under', n: 'Bookworm', l: 'A pale worm in tiny spectacles that lives under the Academy library and eats only footnotes, and only the boring ones.', h: 'At the foot of the library steps, Underneath.' },
    { id: 'well-frog', r: 'Uncommon \u00b7 Underneath', g: 'under', n: 'Well-Frog', l: 'Lives at the bottom of the village well and has heard every wish ever dropped down it. Far too polite to say which came true.', h: 'At the bottom of the village well.' },
    { id: 'spore-moth', r: 'Common \u00b7 Underneath', g: 'under', n: 'Spore Moth', l: 'Pale green and dusted with glow. Carries spores from cap to cap, so there will always be new glowcaps. Takes this very seriously.', h: 'Round the tops of the glowcaps.' },
    { id: 'cave-axolotl', r: 'Uncommon \u00b7 Underneath', g: 'under', n: 'Cave Axolotl', l: 'Pink, frilly-gilled and always smiling, it paddles in the hot spring and has never once been in a hurry.', h: 'In the hot spring in the Glowcap Caverns.' },
    { id: 'cap-crab', r: 'Rare \u00b7 Underneath', g: 'under', n: 'Cap Crab', l: 'A little crab that wears a mushroom cap for a shell, and finds a bigger one when it grows. The mushrooms find it flattering.', h: 'Something red walks sideways near the hot spring.' },
    { id: 'echo-bat', r: 'Uncommon \u00b7 Underneath', g: 'under', n: 'Echo Bat', l: 'Says back whatever it hears, perfectly, for years. The one in the old market still remembers the market calls from three hundred years ago.', h: 'Under the awning of an old market stall.' },
    { id: 'street-bunny', r: 'Common \u00b7 Underneath', g: 'under', n: 'Street Bunny', l: 'A real bunny, round and grey and soft, made entirely of very clean dust. Hops off to tidy things.', h: 'In the quiet corners of the Old Streets.' },
    { id: 'soot-cat', r: 'Rare \u00b7 Underneath', g: 'under', n: 'Soot Cat', l: 'Black as a cold chimney, warm as a full one. Sleeps on warm stones and pretends to be a carving.', h: 'A very lifelike stone cat in the Old Streets.' },
    { id: 'founders-owl', r: 'Uncommon \u00b7 Underneath', g: 'under', n: 'Founders\' Owl', l: 'A small grey owl that nests in the old griffin banners and hoots on the hour, every hour, in case anybody is keeping time.', h: 'In a banner in the Founders\' Hall.' },
    { id: 'archive-mouse', r: 'Rare \u00b7 Underneath', g: 'under', n: 'Archive Mouse', l: 'Wears tiny cotton gloves and files crumbs alphabetically. Has kept the founders\' archive in perfect order for three hundred years.', h: 'In the archive off the Founders\' Hall.' },
    { id: 'button-crab', r: 'Common \u00b7 Emberdown', g: 'east', n: 'Button Crab', l: 'Finds a button, wears it, and from that moment on considers itself in uniform. Will salute anybody. Patrols the same bit of beach, back and forth, in case.', h: 'On the sand by the boat, on Emberdown.' },
    { id: 'nest-wren', r: 'Uncommon \u00b7 Emberdown', g: 'east', n: 'Nest Wren', l: 'The smallest bird on the island, in the biggest house. Has plans for it. Has done one corner.', h: 'In an empty nest on Emberdown. Look for something very small.' },
    { id: 'ember-newt', r: 'Rare \u00b7 Emberdown', g: 'east', n: 'Ember Newt', l: 'Sleeps in the exact middle of a dragon\u2019s bed, because it is the warmest place there is. Hisses like a kettle when it is happy. It is nearly always happy.', h: 'Asleep in a warm hollow on Emberdown.' },
    { id: 'cloud-yak', r: 'Legendary \u00b7 The Windsteps', g: 'east', n: 'Cloud Yak', l: 'Enormous, soft, and asleep through nearly everything. Fell asleep in the Wind\u2019s Door because it was cosy, and stopped the wind for a week. Has been told. Did not wake up.', h: 'Something is snoring behind the third bridge.' },
    { id: 'paper-moth', r: 'Rare \u00b7 The Windsteps', g: 'east', n: 'Paper Moth', l: 'Lives among kites, and is often taken for one. It considers this the highest praise. Goes pink when noticed.', h: 'Look closely at the kites in Highstring. One pole has two.' },
    { id: 'step-hare', r: 'Uncommon \u00b7 The Windsteps', g: 'east', n: 'Step Hare', l: 'Jumps from mountain to mountain in one go, and then waits for you, looking patient. Has never used a bridge. Mentions it.', h: 'On whichever peak you are not on.' },
    { id: 'cloud-trout', r: 'Uncommon \u00b7 The High Steps', g: 'east', n: 'Cloud Trout', l: 'Lives in the cloud sea, and is about nine parts cloud itself. Jumps for the view. Lands without a splash, only a small \u201cfff\u201d.', h: 'Watch the cloud below the tower.' },
    { id: 'weathercock', r: 'Rare \u00b7 The High Steps', g: 'east', n: 'Weathercock', l: 'A real one, with feathers. Points the wrong way out of principle, and has never once got it right by accident, which takes skill.', h: 'On a post by the tower, being wrong.' },
    { id: 'thunder-mouse', r: 'Rare \u00b7 The High Steps', g: 'east', n: 'Thunder Mouse', l: 'Very small, very shy, and goes off like a thunderstorm when surprised. Is so sorry. Is so, so sorry.', h: 'Scurrying about in front of the tower. Say hello gently.' },
    { id: 'sun-finch', r: 'Uncommon \u00b7 The Aerie', g: 'east', n: 'Sun Finch', l: 'Small, gold, and only sings facing east. Knows four notes, and considers that plenty.', h: 'On the terrace at the Aerie, near the edge.' },
    { id: 'bean-snail', r: 'Rare \u00b7 The Aerie', g: 'east', n: 'Beanstalk Snail', l: 'Climbs all day, reaches the top, sees the finest view in the world, and forgets what it came up for. Comes down to think.', h: 'On the tallest beanpole in Brisk\u2019s garden.' },
    { id: 'pie-magpie', r: 'Uncommon \u00b7 The Aerie', g: 'east', n: 'Pie Magpie', l: 'Has never stolen a pie, and will tell you so before you ask. The pastry on its beak is a coincidence.', h: 'Loitering outside the kitchen at the Aerie.' },
    { id: 'brass-cricket', r: 'Common \u00b7 Embermarch', g: 'march', n: 'Brass Cricket', l: 'Chirps exactly once a second. The Thimblings set every clock they have by it. Nobody has told it, in case it gets nervous.', h: 'In the grass by the path, in Embermarch. Listen.' },
    { id: 'hay-vole', r: 'Uncommon \u00b7 Embermarch', g: 'march', n: 'Hay Vole', l: 'Takes its house wherever it goes. The house has a chimney and a doormat. Is always just moving in, and is always very pleased with the view.', h: 'Look for a very small house, going for a walk.' },
    { id: 'kettle-lark', r: 'Rare \u00b7 Embermarch', g: 'march', n: 'Kettle Lark', l: 'Sings exactly like a kettle coming to the boil. Has made a great many people get up. Has never once been sorry.', h: 'Near the breakfast kitchen, whistling.' },
    { id: 'towel-heron', r: 'Common \u00b7 The High Pools', g: 'march', n: 'Towel Heron', l: 'Stands beside hot pools on one leg, holding a towel, for whoever gets out next. Has a spare. Has never been thanked quite enough.', h: 'By the bottom pool, above Lanternfall.' },
    { id: 'soap-otter', r: 'Uncommon \u00b7 The High Pools', g: 'march', n: 'Soap Otter', l: 'Always covered in bubbles. Nobody has seen what it looks like underneath, and it would rather you did not ask.', h: 'Next to the middle pool. Look for foam.' },
    { id: 'lantern-bat', r: 'Rare \u00b7 Lanternfall', g: 'march', n: 'Lantern Bat', l: 'Hangs in a row with the lanterns and hopes to be taken for one. Glows when they do, out of sheer determination.', h: 'One of the lanterns in Lanternfall has ears.' },
    { id: 'dumpling-cat', r: 'Uncommon \u00b7 Lanternfall', g: 'march', n: 'Dumpling Cat', l: 'Sleeps in a steamer, looking exactly like a dumpling. Has been ordered many times. Has never been delivered.', h: 'In a basket, near the toast stall.' },
    { id: 'butter-mouse', r: 'Common \u00b7 Bigmorrow', g: 'march', n: 'Butter Mouse', l: 'Lives in the butter dish. Slides down once a day, and spends the rest of it walking back up. Says that is the good part.', h: 'On the Long Table, near the butter.' },
    { id: 'sugar-ant', r: 'Uncommon \u00b7 Bigmorrow', g: 'march', n: 'Sugar Ant', l: 'Moves one lump of sugar from here to there, and then back. Nobody asked. It has never lost one.', h: 'Look for a sugar lump going for a walk.' },
    { id: 'bumblebus', r: 'Rare \u00b7 Bigmorrow', g: 'march', n: 'Bumblebus', l: 'Runs between the daisy and the foxglove. You wait ages, and then three come at once. No standing on the upper wing.', h: 'Going round and round the Tall Garden, humming.' },
    { id: 'dew-keeper', r: 'Rare \u00b7 Bigmorrow', g: 'march', n: 'Dew Keeper', l: 'Takes in the dew every evening, and puts it out again every morning, one drop at a time. Has never dropped one. Please do not mention it.', h: 'In the Tall Garden, carrying something round and shiny.' },
    { id: 'mortimer', r: 'One of a kind \u00b7 Bag-Ending', g: 'home', n: 'Mortimer', l: 'An armchair. Very large, very green, a little bald on the arms. One creak for no, two for yes. Shuffles about when you are not looking, and has never once admitted it.', h: 'In the parlor of your own house, somewhere that is not his square.' },
    { id: 'teaspoon-jackdaw', r: 'Rare \u00b7 Bag-Ending', g: 'home', n: 'Teaspoon Jackdaw', l: 'Owns forty-one teaspoons. Has counted them. Is counting them now. Please do not stir anything near her.', h: 'On the chimney of the last house on the Quay. Later, on a biscuit tin.' },
    { id: 'plate-duck', r: 'Common \u00b7 Bag-Ending', g: 'home', n: 'Plate Duck', l: 'Will not eat straight off the grass like a common duck. Prefers china. Will make do with a roof.', h: 'By the last house on the Quay, at lunch. It is always lunch.' },
    { id: 'pot-snail', r: 'Uncommon \u00b7 Bag-Ending', g: 'home', n: 'Pot Snail', l: 'Lives in a very small flowerpot. Goes from one end of your garden to the other, and then goes back to see if it has changed.', h: 'On the path between the garden beds, making excellent time.' },
    { id: 'doormat-hedgehog', r: 'Uncommon \u00b7 Bag-Ending', g: 'home', n: 'Doormat Hedgehog', l: 'Lies down outside a front door and waits to be useful. Extremely good at boots. Would rather you did not shake him out.', h: 'Look down before you go in at your own front door.' },
    { id: 'flour-vole', r: 'Common \u00b7 Underneath', g: 'under', n: 'Flour Vole', l: 'White from nose to tail, until it sneezes. Then it is brown, and mortified, and has to go and put itself back on.', h: 'By the sacks at the old mill.' },
    { id: 'sluice-snail', r: 'Uncommon \u00b7 Underneath', g: 'under', n: 'Sluice Snail', l: 'Opens very small gates, very slowly. Has never once been thanked, and has never once minded.', h: 'Asleep in the leaves at the top of Mill Lane.' },
    { id: 'crumb-beetle', r: 'Common \u00b7 Underneath', g: 'under', n: 'Crumb Beetle', l: 'Marches up and down old tables in a thorough line, checking for crumbs. There have been none for three hundred years. You never know.', h: 'On the table in the feast kitchen.' },
    { id: 'sleep-sparks', r: 'Rare \u00b7 The Star Chamber', g: 'north', n: 'Sleep-Sparks', l: 'Tiny gold motes that a sleeping star breathes out, one with every breath. They drift up, glow for a moment, and fade, like a yawn you can see.' },
    { id: 'summit-finch', r: 'Uncommon \u00b7 The Star Chamber', g: 'north', n: 'Summit Finch', l: 'Lives on the windowsills at the top of the world and puffs itself into a perfect round ball against the cold. Likes to look in at warm things.' },
    { id: 'glass-wing-moth', r: 'Uncommon \u00b7 The Star Chamber', g: 'north', n: 'Glass-Wing Moth', l: 'A moth with wings like little window panes. Loves lanterns. Loves stars far, far more.' },
    { id: 'teacup-crab', r: 'Common \u00b7 the sunken wrecks', g: 'saltfang', n: 'Teacup Crab', l: 'A hermit crab that lives in a fine china teacup with a blue band. It says the teacup chose it. It has never once been offered tea, and lives in hope.', h: 'Scuttling across the sand inside the Saltfang wrecks.' },
    { id: 'puff-pufferfish', r: 'Common \u00b7 the sunken wrecks', g: 'saltfang', n: 'Huffing Pufferfish', l: 'Bobs about the wrecks looking calm, until poked. Then it is a spiky ball and it is not happy about it.', h: 'Drifting inside the Saltfang wrecks. Give it a poke.' },
    { id: 'light-jelly', r: 'Uncommon \u00b7 the sunken wrecks', g: 'saltfang', n: 'Lightdrift Jelly', l: 'A glassy jellyfish that drifts up through the shafts of light, glowing faintly. It has no plans, and it is very good at them.', h: 'Rising through the water inside the Saltfang wrecks.' },
    { id: 'slow-starfish', r: 'Uncommon \u00b7 the sunken wrecks', g: 'saltfang', n: 'Unhurried Starfish', l: 'Crossing the sand at a hand-span a week. It stops now and then to consider where it is going. It considers for some time.', h: 'On the sand inside the Saltfang wrecks. You may need to wait.' },
    { id: 'seahorse-sentry', r: 'Uncommon \u00b7 the sunken wrecks', g: 'saltfang', n: 'Seahorse Sentry', l: 'A seahorse in a tiny admiral\'s hat, on guard since the wrecks sank. Nobody has told it the war is over. Or which war.', h: 'Diving in the Saltfang wrecks, by day.' },
    { id: 'target-sprite', r: 'Uncommon \u00b7 the Practice Grounds', g: 'grounds', n: 'Target Sprite', l: 'A tiny green sprite that lives inside the floating rune-targets and peeks out to see who missed. Everybody missed.', h: 'In the rune-targets on the Practice Grounds.' },
    { id: 'lake-noodle', r: 'Rare \u00b7 the Student Lake', g: 'grounds', n: 'Lake Noodle', l: 'A very shy, very long-necked lake creature. Only its head ever peeks up, and only when it thinks nobody is looking.', h: 'On the Student Lake, mostly at dusk.' },
    { id: 'dock-frog', r: 'Common \u00b7 the Student Lake', g: 'grounds', n: 'Dock Frog', l: 'Sits at the very end of the dock and judges the rowing. Harshly.', h: 'On the end of the dock, at dusk and after dark.' }
  );
  CREATURES.push(
    { id: 'ruinback-snail', r: 'Rare \u00b7 the Old Wood', g: 'forest', n: 'Ruinback Snail', l: 'A great patient snail with a broken tower on its shell. It did not pick up the tower. The tower sat down on it, and neither has had the heart to mention it.', h: 'Crossing the lower part of the Old Wood, very slowly.' },
    { id: 'acorn-sentinel', r: 'Uncommon \u00b7 the Old Wood', g: 'forest', n: 'Acorn Sentinel', l: 'Guards a path nobody has told him about, with a leaf-tipped spear and enormous seriousness.', h: 'Standing watch near the way in to the Old Wood.' },
    { id: 'hushling', r: 'Uncommon \u00b7 the Old Wood', g: 'forest', n: 'Hushling', l: 'A round little listener with leaves for ears. It insists on silence and is allergic to practically everything.', h: 'Far side of the Old Wood, past the stream.' },
    { id: 'moss-warden', r: 'Uncommon \u00b7 the Sunken Garden', g: 'sunken', n: 'Moss Warden', l: 'A hedge-shaped caretaker with a very serious pair of shears. It spends every day trimming itself, and has no idea it is the hedge.', h: 'Among the old hedges of the Sunken Garden.' },
    { id: 'fountain-newt', r: 'Common \u00b7 the Sunken Garden', g: 'sunken', n: 'Fountain Newt', l: 'A tiny diver who believes the dry fountain is entirely his own. After dark, he is quite right.', h: 'On the rim of the old fountain.' },
    { id: 'jar-shrimp', r: 'Rare \u00b7 the Sunken Garden', g: 'sunken', n: 'Jar Shrimp', l: 'Lives in one jam jar and keeps it spotless. Owns a pebble, a bit of weed and a doormat, and would like you to wipe your feet.', h: 'On the top shelf of the cellar under the garden.' },
    { id: 'lantern-moth', r: 'Rare \u00b7 the Sunken Garden', g: 'sunken', n: 'Lantern Moth', l: 'Carries a small glowing lamp and will happily lead you anywhere, right up until it forgets where.', h: 'Drifting over the old paving of the Sunken Garden.' },
    { id: 'orchard-dormouse', r: 'Uncommon \u00b7 Applecross Hill', g: 'hill', n: 'Orchard Dormouse', l: 'A round, sleepy mouse with a tail like a feather duster. It once slept so soundly in the windmill gears that the whole mill stopped. Now it reviews a different apple tree every day.', h: 'In the windmill\'s gears, or asleep under an apple tree.' },
    { id: 'scrumping-crow', r: 'Common \u00b7 Applecross Hill', g: 'hill', n: 'Scrumping Crow', l: 'Steals apples on principle and returns them out of politeness, usually polished. Has never once admitted to anything.', h: 'Hopping along the orchard fence.' },
    { id: 'hill-hare', r: 'Rare \u00b7 Applecross Hill', g: 'hill', n: 'Hill Hare', l: 'Fast, proud and slightly ridiculous. Spends every evening racing the shadows of the windmill sails, and keeps its own score.', h: 'In the meadow below the windmill; at dusk, round the mill.' });
  var CBYID = {}; CREATURES.forEach(function (c) { CBYID[c.id] = c; });

  // ------------------------------------------------------------------ pixel icons (16x16, original)
  var PAL = {
    k: '#2b2140', y: '#e8b84a', Y: '#fff0b0', o: '#b07a2a', r: '#d6453d', R: '#8e2430', w: '#f7f1e3',
    g: '#a8a2b4', G: '#6a6478', s: '#c9bfae', S: '#8f8576', b: '#4f86d0', B: '#2f5aa0', c: '#a8dcf4',
    t: '#4fa06a', T: '#2f6b4f', n: '#9a6838', N: '#5e3c22', p: '#8a6ad0', P: '#4a3a6e', O: '#f08a3c',
    e: '#fff3c4', m: '#c9f3e2', a: '#7f9fb8', A: '#55738e', l: '#b5543a', L: '#7a3226',
    h: '#a6dc78', u: '#6cc4bc', d: '#3e6f86', v: '#7c64d8', E: '#e6d6b4', i: '#ff9a5a', q: '#f2a0bf', Q: '#d06a92'
  };
  function blank() { var g = [], y; for (y = 0; y < 16; y++) g.push('................'.split('')); return g; }
  function triforce() {
    var g = blank(), W = [2, 2, 4, 4, 6, 6, 8], y;
    function tri(x0, top) {            // 8 wide, 7 tall stepped triangle, columns x0..x0+7
      for (var i = 0; i < 7; i++) {
        var a = x0 + (8 - W[i]) / 2, b = a + W[i] - 1;
        for (var x = a; x <= b; x++) g[top + i][x] = (i === 6 || x === a || x === b) ? 'o' : (x === a + 1 ? 'Y' : 'y');
      }
    }
    tri(4, 5);                         // one small golden triangle set in the stonework
    for (var sy = 3; sy < 14; sy++) for (var sx = 1; sx < 15; sx++) if (g[sy][sx] === '.' && ((sx + sy) % 5 === 0 || sy === 3 || sy === 13 || sx === 1 || sx === 14)) g[sy][sx] = (sy % 4 === 0 ? 'S' : 's');
    g[14] = '.ksssSsssssSssk.'.split(''); g[15] = '..kkkkkkkkkkkk..'.split('');
    return g.map(function (r) { return r.join(''); });
  }
  function prints() {
    var g = blank(), P = ['o..o..o', '.o.o.o.', '..ooo..', '...o...', '...o...'];
    function put(x0, y0) { for (var j = 0; j < 5; j++) for (var i = 0; i < 7; i++) if (P[j][i] === 'o' && g[y0 + j] && x0 + i < 16) g[y0 + j][x0 + i] = (j < 2 ? 'o' : 'y'); }
    put(8, 0); put(1, 5); put(8, 10);
    return g.map(function (r) { return r.join(''); });
  }
  function letters() {                 // a spilling heap of identical sealed envelopes (red wax)
    var g = blank(), ENV = ['kkkkkkkk', 'kEwwwwEk', 'kwEwwEwk', 'kwwrRwwk', 'kkkkkkkk'];
    [[4, 0], [0, 4], [8, 4], [3, 7], [9, 9], [0, 10], [5, 11]].forEach(function (p) {
      for (var j = 0; j < 5; j++) for (var i = 0; i < 8; i++) { var y = p[1] + j, x = p[0] + i; if (y < 16 && x < 16) g[y][x] = ENV[j].charAt(i); }
    });
    return g.map(function (r) { return r.join(''); });
  }
  var ICONS = {
    'acceptance-letters': letters(),
    'angry-hen': ['..rr.......kkkkk', '.rrrk......kwrwk', '.kwwwk.....kwrwk', 'kwkkwk.....kwrwk', 'Owkwwwk....kwwwk', 'OOwwwwk....kwrwk', '.rkwwwkkk..kkkkk', '..kwwwwwwkk..n..', '..kwwwwwEwwk.n..', '..kwwEwwEEwwkn..', '..kwwEEEEwwwkn..', '...kwwwwwwwk.n..', '....kkkkkkk..n..', '.....y..y....n..', '....yy.yy...NnN.', 'tttttttttttttttt'],
    'triforce-stone': triforce(),
    'pokeball-garden': ['................', '................', '................', '.....kkkkkk.....', '...kkrrrrrrkk...', '..krrYwrrrrrrk..', '..krYwrrrrrrRk..', '.krrrrrrrrrrRRk.', '.krrrrrrrrrRRRk.', '.kNNNNnnNNNNnnk.', 'NNnnNNNNnnNNNNNN', 'nNNtNnNNNNtNnNNn', '.tTtTt.NN.tTtTt.', 'tTtpTtT..tTtyTtT', '.tTtTt....tTtTt.', '................'],
    'hogwarts-sign': ['................', '.kkkkkkkkkkkkkk.', '.kNnnnnnnnnnnNk.', '.knyyynnyynnnnk.', '.knynynnnynnynk.', '.knyyynnyynnynk.', '.knnnynnnynynnk.', '.knyyynnyynynnk.', '.kNnnnnnnnynnNk.', '.kkkkkkkkkkkkkk.', '......kNnk......', '......kNnk......', '......kNnk......', '......kNnk......', '....ttkNnktt....', '...tTtkkkktTt...'],
    'ring-inscription': ['................', '................', '......kkkk......', '....kkyYYykk....', '...kyykkkkyyk...', '..kyyk....kyyk..', '..kyk..r...kyk..', '.kyYk.r.r..kyok.', '.kyyk..r...kyok.', '..kyk......kok..', '..kyyk....kook..', '...kyykkkkook...', '....kkyoookk....', '......kkkk......', '................', '................'],
    'koi-secret': ['................', '................', '................', '.......kk.......', '......kOOk......', '...kkkkOkkkk....', '..kwwOOOOwwOk.kk', '.kwkwOOwwOOOOkOk', '.kwwwOOwwOOOOOOk', '..kwwwwOOOOOkkOk', '...kkkkkkkkk..kk', '................', '..c..ccc..c...cc', '.bcbbbccbbcbbbcb', 'bbBbbbbBbbbbBbbb', '................'],
    'slime-hop': ['................', '................', '................', '................', '.......kk.......', '......kcck......', '.....kcbbbk.....', '....kcbbbbbk....', '...kcbbbbbbbk...', '..kcbkbbbbkbbk..', '..kbbkbbbbkbbk..', '..kbbbbbbbbbbk..', '..kbbbbkkbbbBk..', '...kBBBBBBBBk...', '....kkkkkkkk....', '................'],
    'sword-in-stone': ['......kkkk......', '......kyyk......', '......kNNk......', '......kNNk......', '...kkkkkkkkkk...', '...kyyyyyyyok...', '...kkkkkkkkkk...', '......kwgk......', '......kwgk......', '......kwgk......', '..cbbbkwgkbbbc..', '.bcbbckwgkbbcbb.', 'kssssssssssssssk', 'ksSsssssSssssSsk', '.kkkkkkkkkkkkkk.', '................'],
    'owl-post': ['................', '...kk......kk...', '...knkkkkkknk...', '...knnnnnnnnk...', '..knwwnnnnwwnk..', '..knwkwnnwkwnk..', '..knwwnyynwwnk..', '..knnnnyynnnnk..', '..knkkkkkkkknk..', '..knkwwwwwwknk..', '..knkwwrwwwknk..', '..knkkkkkkkknk..', '...knnnnnnnnk...', '....kkyykyykk...', '.NNNNNNNNNNNNNN.', '................'],
    'bard-tune': ['................', '..k.........kk..', '..kykk......kp..', '..kyyykkk...kp..', '..kykw.yykk.pp..', '..kykw.w..yyk...', '..kykw.w.w.yyk..', '..kykw.w.wyyk...', '..kykw.w.yyk....', '..kykw.wyyk.....', '..kykwyyk.......', '..kykyyk........', '..kyyyk.........', '.kyyyyyk........', '.kkkkkkk........', '................'],
    'ghost-lantern': ['......kk........', '.....k..k.......', '.....kkkk.......', '....kGGGGk......', '...kGkkkkGk.....', '...kkmeemkk.....', '...kmeYYemk.....', '...kmeYYemk.....', '...kkmeemkk.....', '...kGkkkkGk.....', '....kGGGGk......', '.....kkkk.......', '..m.......m.....', '.m.m..m..m.m.m..', 'm...mm.mm...m...', '................'],
    'chocobo-spot': prints(),
    'dragon-scale': ['................', '....kkkkkkkk....', '...kttttttttk...', '..ktmmtttttTTk..', '..ktmtttttttTk..', '..kttttttttTTk..', '..kttttttttTTk..', '...kttttttTTk...', '...ktttttTTTk...', '....kttttTTk....', '....ktttTTTk....', '.....kttTTk.....', '......ktTk......', '.......kk.......', '..Y..........Y..', '................'],
    'red-potion': ['................', '......kkkk......', '......kNNk......', '......kkkk......', '......kwwk......', '......kwwk......', '.....kkwwkk.....', '....krwrrrrk....', '...krwrrrrrrk...', '...krwrrrrrrk...', '...krrrrrrrRk...', '...krrrrrrRRk...', '....kRRRRRRk....', '.....kkkkkk.....', '................', '................'],
    'everyflavour-beans': ['................', '................', '................', '..r.....t.......', '...rr.tt..bb.O..', '..kkkkkkkkkkkk..', '..kpppppppppPk..', '..kwwwwwwwwwPk..', '..kpppppppppPk..', '..kwwyywwwwwPk..', '..kppyyppppPPk..', '..kwwwwwwwwwPk..', '..kpppppppppPk..', '..kkkkkkkkkkkk..', '................', '................'],
    'blue-ocarina': ['................', '................', '................', '......kkkkk.....', '....kkccbbbkk...', '...kcbbkbbbbbk..', '..kcbbbbbbkbbBkk', '..kbbkbbbbbbbBBk', '..kbbbbbkbbbBBkk', '...kbbbbbbbBBk..', '....kkBBBBBkk...', '......kkkkk.....', '................', '..y.........y...', '.yYy.......yYy..', '..y.........y...'],
    'mushroom-stew': ['.m..m......m..m.', '......kkkk......', '....kkmmmmkk....', '...kmmemmeemk...', '..kmmmmmmmmmmk..', '..kmeemmmmemmk..', '..kkkkkeekkkkk..', '..kGGGkeekGGGk..', '.kGOOOOeeOOOOGk.', '.kGOiOOOOOOiOGk.', 'kkGggggggggggGkk', 'kGGggggggggggGGk', '.kGGggggggggGGk.', '..kkGGGGGGGGkk..', '...kk......kk...', '................'],
    'bottled-message': ['................', '.......kk.......', '......kNnk......', '......kNnk......', '......kcck......', '......kcwk......', '.....kcwwck.....', '....kcwEEwck....', '....kcwEeEck....', '....kcwEEEck....', '....kccwwcck....', '.....kccccck....', '......kkkkk.....', 'bbcbbbbcbbbbcbbb', 'bBbbbBbbbbBbbbBb', '................'],
    'big-sleepy-plush': ['..k..........k..', '.kpk........kpk.', '.kppk......kppk.', '..kppkkkkkkppk..', '..kpppppppppppk.', '.kppkkppppkkppk.', '.kpppppppppppppk', 'kPpppppOOpppppPk', 'kPppeeeeeeeeppPk', 'kPpeeekeeekeepPk', 'kPpeeeeeeeeeepPk', '.kPpeekeeekeepk.', '.kPPpeeeeeeppPk.', '..kkPPPPPPPPkk..', '...kOOk..kOOk...', '................'],
    'talking-hat': ['............kk..', '..........kkpk..', '.........kppk...', '........kpppk...', '.......kpppPk...', '......kppyppk...', '.....kpwyyyPk...', '.....kppyypPPk..', '....kppkpkpPPk..', '....kpkkkkpPPk..', '..kkppppppppPPkk', '.kPpppppppppppPk', '..kkkkkkkkkkkkk.', '....kNnnnnnnNk..', '....kN......Nk..', '....kk......kk..'],
    'cursed-tome': ['....G......G....', '...G.G....G.G...', '...kGkkkkkkGk...', '..kTtttttttttk..', '..kTthhhhhhttkG.', '..kTtttttttttkG.', 'GGkTttkkkkkttkGG', '..kTkyYyyyyktk..', '..kTkykykykktk..', '..kTkkkkkkkktkG.', '..kTtttttttttkG.', '..kTthhhhhhttk..', '..kTttttttttwk..', '..kkwwwwwwwwwk..', '...kkkkkkkkkk...', '................'],
    'glowing-shard': ['.....kkkkkk.....', '....kcwwcc.k....', '...kc......ck...', '..kc...v....ck..', '..kc..vev...ck..', '..k..vpevv...k..', '..k..vpeev...k..', '..k...vpv....k..', '..k....v.....k..', '..k..........k..', '..k...e.e....k..', '.kkkkkkkkkkkkkk.', '.kyoyyyyyyyyyok.', '..kNnnnnnnnnNk..', '..kNnnnnnnnnNk..', '..kkkkkkkkkkkk..'],
    'another-castle-note': ['................', '..kkkkkkkkkkkk..', '..kwwwwwwwwwwk..', '..kwGGGGGGwwwk..', '..kwwwwwwwwwwk..', '..kwGGGGwGGGwk..', '..kwwwwwwwwwwk..', '..kwGGGwwkkwwk..', '..kwwwwwwkrrkk..', '..kEEEEEkrRrrk..', '..kwwwwwkrrrrk..', '..kwGGGwwkrRk...', '..kwwwwwwwkkk...', '..kEEEEEEEEEk...', '..kkkkkkkkkkk...', '................'],
    'suspicious-cake': ['.......k..kkk...', '......kYk.kwrk..', '......kek.kwrk..', '......kwk.kkkk..', '...kkkkwkkkkk...', '..keweeeweeewk..', '..kwqwqwqwqwqk..', '..kqqqqqqqqqQk..', '..kqqqqqqqqqQk..', '..kNNNNNNNNNNk..', '..kqqqqqqqqqQk..', '..kNnNNNnNNNNk..', '.kgggggggggggggk', '..kkkkkkkkkkkk..', '................', '................'],
    'winged-golden-ball': ['................', '.kkk........kkk.', 'kEEEkk....kkEEEk', 'kEeiEEk..kEEieEk', 'kEiiiEEkkEEiiiEk', 'kEEiEEkyykEEiEEk', '.kEEEkyYyykEEEk.', '..kkkoyYyyokkk..', '...kEkoyyokEk...', '...kEEkookEEk...', '....kkk..kkk....', '................', '.....Y....Y.....', '...Y...Y.....Y..', '................', '................'],
    'garden-sprite': ['.......kk.......', '......khhk......', '.....khhthk...Y.', '....khhhtthk.YeY', '...kkhhhhhhkk.Y.', '....kkkkkkkk....', '....keeeeeek....', '....kekeekek....', '....keeeeeek....', '.....kkttkk.....', '....kttttttk....', '...kthttttTTk...', '....kttttTTk....', '.....kkkkkk.....', '.....kk..kk.....', '..Y.........Y...'],
    'imp': ['................', '..kk......kk....', '..klk....klk....', '...klkkkklk.....', '...kllllllk.....', '..kllykkyllk....', '..kllllllllk....', '..klwkwkwllk....', '...kllllllk..T..', '..kLlllllLk.kTk.', '.kLkllllkLkkOOOk', '.kk.kLLk..kOOiOk', '....kLLk..kOOOOk', '...kL..Lk..kkkk.', '...kk..kk.......', '................'],
    'moth-fairies': ['................', '.k.k............', 'kekek.......k.k.', 'kepek......kekek', '.kek.......kepek', '............kek.', '......eee.......', '.....eYYYe......', '....eYYeYYe.....', '.....eYYYe......', '......eee..k.k..', '..........kekek.', '..k.k.....kepek.', '.kekek.....kek..', '.kepek..........', '..kek...........'],
    'baby-dragon': ['..........SSS...', '.........S...S..', '..........SSS...', '....kk..........', '...khtk...kk....', '..khttkk.kvk....', '.kttkttk.kvvk...', '.kttttttkkvvk...', '..kkttttttttkk..', '...kteeettttTk..', '..kteeeeetttTTk.', '..kteeeeettTTTk.', '...kkeeetttTTk.k', '....kkkktttTTkTk', '........kkkkkTk.', '.............k..'],
    'water-sprites': ['................', '.........c......', '........kck.....', '.......kccck....', '.......kkckk....', '.......kccck....', '..c.....kkk.....', '.kck............', 'kccck......c....', 'kkckk.....kck...', '.kkk.....kccck..', '.........kkckk..', '..cc..c...kkk.c.', '.bcbbbcbbbccbbcb', 'bbbBbbbbbBbbbbbb', '................'],
    'island-turtle': ['.......kk.......', '......khhk......', '.....khhthk.....', '....khhhhhtk....', '......khhk......', '.......kn.......', '....kkkknkkk....', '...knTtTtTtnk...', '..knTtTtTtTtnk..', '.knnnnnnnnnnnnk.', '.kkNNNNNNNNNNkuuk', '..kuuk...kuuk.kk', '..kkk....kkk....', '.bcbbbccbbbbbcbb', 'bbbBbbbbbBbbbbbB', '................'],
    'lake-serpent': ['................', '................', '..kk............', '.kuuk...........', 'kuYukk......v...', 'kuuuuk....kvvk..', '.kkduk...kuuuuk.', '...kuk..kuudduuk', '...kuuk.kuk..kuk', '..ccuuc.cuc..cuc', '.bcbbbbbbbbbbbbb', 'bbbBbbbbbBbbbbbB', '................', '..b....b.....b..', '................', '................'],
    'owl-courier': ['................', '..kk.......kk...', '..kGk.....kGk...', '..kGGkkkkkGGk...', '.kGgggggggggGk..', '.kgyykgggyykgk..', '.kgyykOOOyykgk..', '.kggggkOkggggk..', '.kGgLggggggggGk.', '.kGggLgggggGGk..', '.kGgggLgnnnnGk..', '..kGgggknnnnk...', '...kGGGknnnnk...', '....kykkkkyk....', '.NNNNNNNNNNNNNN.', '................'],
    'griffin': ['................', '.........kkk....', '........kyyok...', '...kk..kyyyok...', '..kwwk.kyyook...', '.kwkwwkkyyok....', 'kOkwwwwkyok.....', '.kkwwwwnnnnkk...', '...knnnnnnnnnk..', '...knnnnnnnnnnk.', '....knnkkknnkNNk', '....knk...knk.kN', '....kyk...kyk...', '...kkk...kkk....', '................', '................'],
    'phoenix': ['................', '...kk...........', '..kiik...kkk....', '.kykikkkkiiik...', 'kykiiiikkiiyik..', '.k.kiiiiiiiyk...', '....kOiiiiik....', '.....kOrOiik....', '......kOrrOk....', '.......kvprOk...', '........kvvprk..', '.........kvv.vk.', '.......Y..kv..v.', '.....Y...Y......', '...Y.......Y....', '................'],
    'elf-traveller': ['................', '......kkkk......', '....kkttttkk....', '...kttttttttk...', '..kttyyyyyyttk..', '..ktyeeeeeeytk..', 'kk.kyekeekeyk.kk', 'keekeeeeeeeekeek', '.kkkyeeoeeyk.kk.', '...kyyeeeeyyk...', '..kttykkkkyttk..', '.ktttthTTtttttk.', '.kttthTTTTttttk.', '.ktttTTTTTTtttk.', '.kkkkkkkkkkkkkk.', '................'],
    'dwarf-merchant': ['................', '.....kkkkkk.....', '....kGggggGk....', '...kGgggggggk...', '...kkkkkkkkkk...', '...keekeekeek...', '...keeeOOeeek...', '..kOOOOOOOOOOk..', '..kOOOOOOOOOOk..', '..kOOlOOOOlOOk..', '...kOOOOOOOOk...', '..knkOOOOOOknk..', '.knnnkOOOOknnnk.', '.knnnnkkkknnnnk.', '.kkkkkkkkkkkkkk.', '................'],
    'wandering-wizard': ['.......kk.......', '......kdk.......', '.....kddk.......', '.....kdddk......', '....kdddddk..kk.', '..kkkdvvvdkkkYYk', '.kdddddddddddkYk', '..kkkeeeeekkk.k.', '....kekeeek...k.', '....knnnnnk...k.', '...kunnnnnuk..k.', '..kuuunnnuuuk.k.', '..kuuuunuuuuukk.', '..kuuuuuuuuuuk..', '..kkkkkkkkkkkk..', '................'],
    paw: ['................', '..kk......kk....', '.kook....kook...', '.kook....kook...', '..kk.kk..kk.....', '....kook........', '....kook..kk....', '.....kk..kook...', '...kkkkk.kook...', '..kooooook.kk...', '.kooYooooook....', '.koooooooook....', '..koooooook.....', '...kkkkkkk......', '................', '................'],
    book: ['................', '..kkkkkkkkkkkk..', '.kLllllllllllk..', '.kLlyyyyyylllk..', '.kLlyllllylllk..', '.kLlyllllylllyk.', '.kLlyyyyyyllyyk.', '.kLlllllllllyyk.', '.kLlllllllllllk.', '.kLlllllllllllk.', '.kLwwwwwwwwwwwk.', '.kLgwwwwwwwwwgk.', '..kkkkkkkkkkkk..', '................', '................', '................'],
    star: ['.......kk.......', '......kyyk......', '......kyyk......', '.....kyYyyk.....', 'kkkkkkyYyykkkkkk', 'kyyyyyYyyyyyyyok', '.kyyyyyyyyyyyok.', '..kyyyyyyyyyok..', '...kyyyyyyyok...', '...kyyyyyyyyk...', '..kyyyykkyyyok..', '..kyyykk.kkyok..', '.kyyok.....kook.', '.kkkk.......kkk.', '................', '................']
  };
  // v11 icons (all original), drawn from simple shapes
  function paint16(fn) {
    var g = blank();
    var api = {
      px: function (x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < 16 && y < 16) g[y][x] = c; },
      rect: function (x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) api.px(x + i, y + j, c); },
      blob: function (cx, cy, rx, ry, c, o) {   // filled ellipse with a dark outline
        for (var y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry + 1); y++) for (var x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx + 1); x++) {
          var d = Math.pow((x - cx) / rx, 2) + Math.pow((y - cy) / ry, 2), d2 = Math.pow((x - cx) / (rx + 1), 2) + Math.pow((y - cy) / (ry + 1), 2);
          if (d <= 1) api.px(x, y, c); else if (o !== false && d2 <= 1 && g[y] && g[y][x] === '.') api.px(x, y, 'k');
        }
      },
      line: function (x0, y0, x1, y1, c) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (var i = 0; i <= n; i++) api.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); }
    };
    fn(api);
    return g.map(function (r) { return r.join(''); });
  }
  PAL.z = '#e8f0ff'; PAL.x = '#9fe0ff'; PAL.f = '#d8d4e2'; PAL.j = '#c890f0'; PAL.H = '#8fd35a';
  ICONS['retired-adventurer'] = paint16(function (a) {
    a.rect(3, 2, 9, 12, 'k'); a.rect(4, 3, 7, 10, 'w'); a.rect(4, 3, 7, 2, 'N'); a.rect(4, 7, 7, 1, 'N'); a.rect(4, 11, 7, 1, 'N');
    a.px(5, 5, 'k'); a.px(9, 5, 'k'); a.px(5, 9, 'k'); a.px(9, 9, 'k'); a.rect(2, 6, 1, 3, 'k'); a.rect(12, 6, 1, 3, 'k');
    a.line(0, 8, 14, 5, 'o'); a.line(0, 9, 14, 6, 'O'); a.px(14, 5, 'y'); a.px(15, 4, 'y'); a.px(15, 6, 'y'); a.px(0, 7, 'r'); a.px(0, 10, 'r');
  });
  ICONS['dangerous-turnip'] = paint16(function (a) {
    a.line(8, 6, 3, 1, 'T'); a.line(8, 6, 8, 0, 't'); a.line(8, 6, 13, 1, 'T'); a.line(7, 6, 5, 2, 't'); a.line(9, 6, 11, 2, 't');
    a.blob(8, 10, 5, 4.4, 'w'); for (var y = 6; y <= 9; y++) for (var x = 3; x <= 13; x++) if (Math.pow((x - 8) / 5, 2) + Math.pow((y - 10) / 4.4, 2) <= 1) a.px(x, y, y === 9 ? 'q' : 'j');
    a.px(6, 8, 'e'); a.px(5, 9, 'e'); a.px(7, 12, 'g'); a.rect(8, 14, 1, 1, 'E'); a.px(9, 15, 'E');
    a.px(1, 12, 'y'); a.px(2, 11, 'Y'); a.px(1, 11, 'O'); a.px(14, 12, 'y'); a.px(14, 11, 'O');
    a.line(14, 1, 14, 9, 'f'); a.line(15, 1, 15, 9, 'z'); a.px(14, 0, 'f'); a.rect(12, 10, 5, 1, 'y'); a.rect(14, 11, 2, 2, 'O');
  });
  ICONS['mother-moss'] = paint16(function (a) {
    a.line(4, 4, 2, 1, 'e'); a.line(5, 3, 5, 0, 'e'); a.px(8, 2, 'H'); a.px(9, 2, 'h'); a.px(10, 1, 'q');
    a.blob(8, 7, 5, 4.2, 't'); a.blob(12, 9, 3, 2, 'h'); a.px(14, 8, 'k'); a.px(12, 6, 'k'); a.px(8, 6, 'k');
    a.line(9, 4, 11, 4, 'y'); a.rect(7, 5, 5, 4, '.'); a.px(7, 5, 'y'); a.px(8, 5, 'y'); a.px(9, 5, 'y'); a.px(10, 5, 'y'); a.px(10, 6, 'y'); a.px(10, 7, 'y'); a.px(9, 8, 'y'); a.px(8, 8, 'y'); a.px(7, 7, 'y'); a.px(7, 6, 'y');
    a.px(8, 6, 'w'); a.px(9, 6, 'm'); a.px(8, 7, 'm'); a.px(9, 7, 'k'); a.px(9, 6, 'k'); a.px(13, 11, 'r'); a.px(11, 10, 'q');
    a.rect(2, 12, 12, 3, 'k'); a.rect(3, 12, 10, 2, 'v'); a.px(5, 12, 'j'); a.px(8, 13, 'j'); a.px(11, 12, 'j'); a.rect(3, 14, 10, 1, 'P');
  });
  ICONS['gargoyle-pebble'] = paint16(function (a) {
    a.line(3, 5, 2, 0, 'G'); a.line(4, 5, 3, 1, 's'); a.line(12, 5, 13, 0, 'G'); a.line(11, 5, 12, 1, 's');
    a.blob(8, 8, 5.5, 4.6, 's'); a.blob(8, 11, 3, 2, 'g'); a.rect(5, 6, 2, 2, 'y'); a.rect(9, 6, 2, 2, 'y'); a.px(6, 7, 'k'); a.px(10, 7, 'k'); a.px(5, 6, 'Y'); a.px(9, 6, 'Y');
    a.px(8, 9, 'S'); a.px(6, 11, 'w'); a.px(10, 11, 'w'); a.line(6, 10, 10, 10, 'k'); a.px(2, 9, 'q'); a.px(14, 9, 'q');
    a.rect(2, 13, 12, 2, 'k'); a.rect(3, 13, 10, 1, 'S'); a.px(5, 13, 't'); a.px(6, 13, 't');
  });
  ICONS['moon-stag'] = paint16(function (a) {
    a.line(5, 7, 3, 3, 'x'); a.line(3, 3, 2, 0, 'c'); a.line(4, 5, 1, 4, 'c'); a.line(3, 3, 5, 1, 'c'); a.line(11, 7, 13, 3, 'x'); a.line(13, 3, 14, 0, 'c'); a.line(12, 5, 15, 4, 'c'); a.line(13, 3, 11, 1, 'c');
    a.px(2, 0, 'w'); a.px(14, 0, 'w'); a.px(1, 4, 'w'); a.px(15, 4, 'w'); a.px(5, 1, 'w'); a.px(11, 1, 'w');
    a.blob(8, 10, 3.6, 3.8, 'z'); a.rect(7, 13, 3, 2, 'z'); a.rect(7, 14, 3, 1, 'f'); a.px(8, 14, 'k'); a.px(5, 9, 'k'); a.px(11, 9, 'k'); a.px(8, 6, 'x'); a.px(7, 7, 'x'); a.px(8, 7, 'c');
    a.px(4, 7, 'f'); a.px(12, 7, 'f'); a.px(5, 8, 'q'); a.px(11, 8, 'q');
  });
  ICONS['dewdrop-foal'] = paint16(function (a) {
    a.line(8, 5, 9, 0, 'y'); a.px(8, 3, 'Y'); a.px(9, 1, 'Y');
    a.blob(4, 9, 3, 5, 'q'); a.px(4, 6, 'x'); a.px(3, 9, 'x'); a.px(4, 12, 'j');
    a.blob(9, 9, 4.6, 4.2, 'w'); a.px(6, 5, 'q'); a.px(7, 4, 'x'); a.rect(10, 12, 4, 2, 'e'); a.px(13, 12, 'q'); a.px(11, 7, 'k'); a.px(11, 8, 'k'); a.px(10, 7, 'Y'); a.px(8, 10, 'q');
    a.px(12, 4, 'f'); a.px(13, 5, 'f'); a.px(1, 14, 'x'); a.px(14, 1, 'x'); a.px(2, 2, 'c');
  });
  ICONS['fluffikins'] = paint16(function (a) {
    a.blob(8, 9, 7, 5.4, 'E'); a.blob(8, 5, 3, 3, 'o'); a.blob(3, 7, 2.6, 2.6, 'E'); a.blob(13, 7, 2.6, 2.6, 'E');
    a.px(7, 4, 'k'); a.px(9, 4, 'k'); a.px(8, 6, 'k'); a.px(3, 6, 'k'); a.px(4, 6, 'k'); a.px(2, 8, 'c'); a.px(2, 9, 'c'); a.px(12, 6, 'k'); a.px(14, 6, 'k');
    a.rect(1, 2, 5, 2, 'p'); a.px(5, 1, 'e'); a.px(4, 1, 'p'); a.px(11, 5, 'r'); a.px(13, 5, 'r'); a.px(12, 4, 'R');
    a.rect(6, 7, 4, 1, 'k'); a.px(7, 8, 'w'); a.px(9, 8, 'w'); a.rect(4, 11, 8, 2, 'y'); a.px(6, 11, 'Y'); a.px(10, 13, 'O');
  });
  ICONS['cellar-mimic'] = paint16(function (a) {
    a.rect(1, 6, 14, 8, 'k'); a.rect(2, 7, 12, 6, 'n'); a.rect(2, 7, 12, 2, 'o'); a.rect(1, 3, 14, 4, 'k'); a.rect(2, 4, 12, 3, 'n'); a.rect(2, 4, 12, 1, 'o');
    a.rect(7, 6, 2, 3, 'y'); a.px(7, 7, 'Y'); for (var i = 2; i <= 12; i += 2) { a.px(i, 7, 'w'); a.px(i + 1, 6, 'w'); }
    a.rect(4, 3, 2, 2, 'y'); a.rect(10, 3, 2, 2, 'y'); a.px(5, 4, 'k'); a.px(11, 4, 'k');
    a.rect(6, 9, 4, 3, 'r'); a.rect(7, 12, 2, 2, 'r'); a.px(8, 10, 'R'); a.rect(1, 13, 14, 1, 'N'); a.px(1, 14, 'k'); a.px(14, 14, 'k');
  });

  // v12 icons (Brinehaven Isle; all original)
  ICONS['watchful-lamp'] = paint16(function (a) {
    a.rect(6, 0, 4, 1, 'k'); a.rect(5, 1, 6, 1, 'r'); a.rect(5, 1, 1, 1, 'R'); a.px(7, 0, 'r');                      // cap
    a.rect(3, 2, 10, 6, 'k'); a.rect(4, 3, 8, 4, 'y'); a.rect(4, 3, 8, 1, 'Y');                                       // lamp room, glowing
    a.rect(5, 4, 6, 2, 'w'); a.rect(7, 4, 2, 2, 'k'); a.px(7, 4, 'O'); a.px(6, 3, 'Y'); a.px(9, 3, 'Y');             // the eye and its pupil
    a.px(2, 4, 'Y'); a.px(1, 4, 'y'); a.px(13, 4, 'Y'); a.px(14, 4, 'y'); a.px(2, 2, 'y'); a.px(13, 2, 'y');          // rays
    a.rect(4, 8, 8, 7, 'k'); a.rect(5, 8, 6, 7, 'w'); a.rect(5, 10, 6, 2, 'r'); a.rect(5, 13, 6, 2, 'r');           // striped tower
    a.rect(10, 8, 1, 7, 'g'); a.rect(7, 11, 2, 2, 'k'); a.rect(3, 15, 10, 1, 'S');
  });
  ICONS['speak-friend-door'] = paint16(function (a) {
    a.rect(2, 3, 12, 13, 'k'); a.rect(3, 4, 10, 12, 's'); a.rect(5, 4, 6, 1, 'k'); a.rect(4, 5, 8, 1, 'k');           // the stone arch
    a.rect(4, 6, 8, 10, 'k'); a.rect(5, 6, 6, 10, 'G'); a.rect(5, 6, 6, 1, 'S'); a.rect(7, 7, 1, 9, 'k');            // sealed leaves
    a.px(3, 3, 'm'); a.px(5, 3, 'm'); a.px(8, 3, 'm'); a.px(10, 3, 'm'); a.px(12, 3, 'm'); a.rect(6, 1, 4, 1, 'm');     // glowing runes above
    a.px(6, 2, 'm'); a.px(9, 2, 'm'); a.px(8, 0, 'e'); a.px(4, 1, 'e');
    a.rect(5, 9, 1, 1, 'y'); a.rect(10, 9, 1, 1, 'y'); a.px(3, 14, 't'); a.px(2, 15, 'T'); a.px(13, 13, 't');
    a.blob(13, 14, 2, 1.6, 'h'); a.px(12, 14, 'T'); a.px(14, 13, 'Y');                                                // a melon, politely refused
  });
  ICONS['splashy-carp'] = paint16(function (a) {
    a.rect(3, 10, 10, 5, 'k'); a.rect(4, 10, 8, 5, 'n'); a.rect(4, 10, 8, 1, 'N'); a.rect(5, 12, 1, 3, 'N'); a.rect(10, 12, 1, 3, 'o');
    a.rect(2, 9, 12, 1, 'k'); a.rect(3, 9, 10, 1, 'g'); a.rect(4, 15, 8, 1, 'k');                                      // pail and rim
    a.blob(9, 4, 3.8, 2.2, 'O'); a.rect(7, 5, 5, 1, 'w'); a.rect(6, 3, 5, 1, 'Y'); a.px(11, 3, 'k'); a.px(12, 4, 'R'); a.px(8, 4, 'i'); // leaping fish
    a.rect(3, 2, 2, 5, 'O'); a.px(2, 1, 'i'); a.px(2, 7, 'i'); a.px(4, 4, 'Y');                                         // flapping tail
    a.px(0, 3, 'c'); a.px(1, 0, 'c'); a.px(14, 1, 'c'); a.px(15, 4, 'c'); a.px(12, 0, 'b'); a.px(6, 0, 'b'); a.px(14, 8, 'b'); a.px(1, 9, 'b'); // splashes
  });
  ICONS['ruin-hum-stone'] = paint16(function (a) {
    a.rect(4, 3, 8, 12, 'k'); a.rect(5, 2, 6, 1, 'k'); a.rect(5, 3, 6, 12, 's'); a.rect(6, 2, 4, 1, 's'); a.rect(5, 3, 2, 12, 'g'); a.rect(10, 4, 1, 11, 'S');
    a.rect(5, 12, 6, 3, 'T'); a.rect(5, 12, 4, 1, 't'); a.px(6, 11, 't'); a.px(9, 11, 'T'); a.px(7, 8, 'm'); a.px(8, 7, 'm'); a.px(8, 9, 'm'); a.px(7, 9, 'k');    // moss and one faint rune
    a.rect(3, 15, 10, 1, 'T');
    a.px(13, 1, 'v'); a.px(14, 1, 'v'); a.line(14, 1, 14, 5, 'v'); a.rect(12, 5, 3, 1, 'v'); a.px(12, 6, 'P');                // a hummed note
    a.px(1, 3, 'p'); a.px(2, 3, 'p'); a.line(2, 3, 2, 6, 'p'); a.px(1, 6, 'P'); a.px(0, 7, 'v');
  });

  // v13 icons (original)
  ICONS['bottomless-pantry-jar'] = paint16(function (a) {
    a.rect(5, 1, 6, 2, 'k'); a.rect(6, 1, 4, 1, 'n'); a.rect(4, 3, 8, 1, 'k'); a.rect(3, 4, 10, 11, 'k'); a.rect(4, 4, 8, 10, 'c'); a.rect(4, 4, 2, 10, 'w');
    a.rect(4, 7, 8, 5, 'q'); a.rect(4, 7, 8, 1, 'Q'); a.rect(5, 8, 6, 3, 'w'); a.px(6, 9, 'k'); a.px(7, 9, 'k'); a.px(8, 9, 'k'); a.px(8, 10, 'k'); a.px(7, 11, 'k'); a.px(7, 12, 'k');
    a.rect(3, 15, 10, 1, 'S'); a.px(1, 6, 'y'); a.px(14, 8, 'y'); a.px(2, 9, 'Y');
  });
  ICONS['royal-pillow-fort'] = paint16(function (a) {
    a.rect(1, 12, 14, 3, 'k'); a.rect(2, 12, 12, 2, 'r'); a.rect(2, 12, 12, 1, 'R');
    a.rect(3, 4, 10, 8, 'k'); a.rect(4, 5, 8, 7, 'w'); a.rect(4, 5, 4, 7, 'E'); a.rect(5, 8, 3, 4, 'k'); a.rect(6, 9, 1, 3, 'N');
    a.rect(3, 3, 3, 3, 'p'); a.rect(10, 3, 3, 3, 'q'); a.rect(6, 2, 4, 3, 'b'); a.px(8, 0, 'y'); a.rect(7, 1, 3, 1, 'y'); a.px(9, 1, 'Y');
    a.px(1, 10, 'z'); a.px(14, 10, 'z');
  });
  ICONS['guest-welcome-mint'] = paint16(function (a) {
    a.rect(1, 9, 14, 6, 'k'); a.rect(2, 9, 12, 5, 'w'); a.rect(2, 9, 12, 1, 'E'); a.rect(2, 13, 12, 1, 'g');
    a.rect(4, 6, 8, 4, 'k'); a.rect(5, 6, 6, 3, 'm'); a.rect(5, 6, 2, 3, 'w'); a.rect(10, 7, 1, 2, 'u'); a.px(6, 7, 'k'); a.px(9, 7, 'k'); a.px(7, 8, 'k'); a.px(8, 8, 'k');
    a.rect(5, 3, 6, 3, 'k'); a.rect(6, 4, 4, 2, 'y'); a.px(5, 2, 'y'); a.px(8, 2, 'Y'); a.px(10, 2, 'y'); a.px(7, 3, 'Y');
  });
  ICONS['nan-lucky-knot'] = paint16(function (a) {
    a.rect(0, 1, 16, 14, 'k'); a.rect(1, 2, 14, 12, 'n'); a.rect(1, 2, 14, 1, 'o'); a.rect(1, 13, 14, 1, 'N');
    a.blob(5, 8, 3, 3, 'E'); a.blob(5, 8, 1.6, 1.6, 'n'); a.blob(11, 8, 3, 3, 'E'); a.blob(11, 8, 1.6, 1.6, 'n'); a.blob(8, 6, 3, 3, 'E'); a.blob(8, 6, 1.4, 1.4, 'n');
    a.rect(6, 12, 4, 2, 'y'); a.px(7, 12, 'Y'); a.px(2, 3, 'g'); a.px(13, 3, 'g');
  });
  ICONS['half-built-boat'] = paint16(function (a) {
    a.rect(4, 4, 9, 11, 'k'); a.rect(5, 5, 7, 9, 't'); a.rect(5, 5, 2, 9, 'h'); a.rect(6, 1, 5, 4, 'k'); a.rect(7, 2, 3, 2, 'T'); a.rect(7, 0, 3, 1, 'n');
    a.rect(8, 3, 1, 8, 'N'); a.rect(6, 5, 1, 5, 'N'); a.rect(10, 5, 1, 5, 'N'); a.rect(6, 5, 3, 2, 'w'); a.rect(9, 6, 2, 2, 'w'); a.rect(5, 11, 7, 2, 'n'); a.rect(5, 11, 7, 1, 'o');
    a.rect(3, 14, 11, 2, 'N'); a.px(1, 6, 'c'); a.px(14, 3, 'c');
  });
  ICONS['lens-wink'] = paint16(function (a) {
    a.rect(4, 12, 8, 3, 'k'); a.rect(5, 12, 6, 2, 'o'); a.blob(8, 7, 5.5, 5.5, 'k'); a.blob(8, 7, 4.5, 4.5, 'y'); a.blob(8, 7, 3, 3, 'Y');
    a.rect(4, 7, 8, 1, 'O'); a.rect(6, 4, 1, 7, 'e'); a.rect(9, 4, 1, 7, 'e'); a.px(2, 7, 'Y'); a.px(13, 7, 'Y'); a.px(8, 0, 'Y'); a.px(3, 2, 'y'); a.px(12, 2, 'y');
    a.rect(7, 8, 2, 1, 'k');
  });
  ICONS['portrait-snore'] = ['...........ccc..', '.kkkkkkkkkkkkkk.', '.kyyyyyyyyyyyyk.', '.kyPPPPppPPPPyk.', '.kyPPPpppppPPyk.', '.kyPPpppppppPyk.', '.kyPkkkkkkkkPyk.', '.kyPPEEEEEEPPyk.', '.kyPPEkEEkEPPyk.', '.kyPPEEEoEEPPyk.', '.kyPwwwwwwwwPyk.', '.kyPwwwwwwwwPyk.', '.kyPPwwwwwwPPyk.', '.kyPPPwwwwPPPyk.', '.kyyyyyyyyyyyyk.', '.kkkkkkkkkkkkkk.'];
  ICONS['stair-shuffle'] = ['................', '................', '................', '...........kkkk.', '...........kwwk.', '.......kkkkkgwk.', '.......kwwwwggk.', '...kkkkkkgggggk.', '...kwwwwwggggGk.', '...kwkwwwwkwgGk.', '...kwwwwwwwwgGk.', '...kkkkkkkkkkkk.', '....pp......pp..', '....kk......kk..', '................', '................'];
  ICONS['vault-moon-lock'] = paint16(function (a) {
    a.rect(2, 2, 12, 12, 'k'); a.rect(3, 3, 10, 10, 'y'); a.rect(3, 3, 10, 1, 'Y'); a.rect(3, 12, 10, 1, 'o'); a.px(3, 3, 'k'); a.px(12, 3, 'k'); a.px(3, 12, 'k'); a.px(12, 12, 'k');
    a.blob(7.5, 7, 3.4, 3.4, 'w'); a.blob(9.2, 6.4, 2.8, 2.8, 'y', false);      // the crescent
    a.px(7, 11, 'k'); a.px(8, 11, 'k'); a.px(7, 12, 'k'); a.px(8, 12, 'k');      // keyhole
  });
  ICONS['vault-spare-key'] = paint16(function (a) {
    a.rect(7, 0, 2, 3, 'k'); a.px(7, 0, 'a'); a.px(8, 1, 'A');                      // the nail
    a.blob(8, 4.5, 2.6, 2.4, 'y'); a.px(8, 4, 'k'); a.px(8, 5, 'k');                // ring and hole
    a.rect(7, 7, 2, 7, 'k'); a.rect(7, 7, 1, 6, 'y'); a.rect(9, 10, 2, 2, 'k'); a.px(9, 10, 'y'); a.rect(9, 13, 2, 1, 'k');   // shaft and teeth
    a.rect(2, 9, 4, 5, 'k'); a.rect(3, 10, 2, 3, 'w'); a.px(3, 11, 'r'); a.px(4, 11, 'r'); a.line(5, 9, 7, 8, 'k');              // the SPARE tag
  });
  ICONS['tower-bell-ding'] = ['................', '.......kk.......', '......kyyk......', '.....kyyyyk.....', '....kyyyyyyk....', '....kyyyyyyk....', '...kyyyyyyyyk...', '...kyywyyyyyk...', '...kywyyyyyyk...', '..kyyyyyyyyyyk..', '..kyyyyyyyyyyk..', '..kkkkkkkkkkkk..', '.....kyyyyk.....', '......kkkk......', '................', '................'];
  ICONS['tower-pigeon-sentry'] = ['.......ck.......', '......kPPk......', '.....kkkkkk.....', '....kwwwwwwk....', '...kwwkwwwwk....', '..okwwwwwwwwk...', '...kwwwwwwwwk...', '..kwwcccwwwwk...', '..kwwccccwwwk...', '...kwwwwwwwk....', '....kkwwwkk.....', '......k..k......', '.....oo..oo.....', '................', '................', '................'];
  ICONS['gate-portal-swirl'] = ['................', '.....kkkkkk.....', '...kkPPPPPpkk...', '..kkppppppPpkk..', '..kpjjjjjppPpk..', '.kpjxxxxxjpPppk.', '.kjjxjjjjjppPpk.', '.kjxjppwwjpPPpk.', '.kpjxjpwwjpPpjk.', '.kpjxjpPppPPpjk.', '.kpjxjjpPPppjjk.', '..kjjxjjpppjjk..', '..kkjjxxjjjxkk..', '...kkjjxxxxkk...', '.....kkkkkk.....', '................'];
  ICONS['thornfox-puzzle-box'] = ['................', '................', '................', '..kkkkkkkkkkkk..', '..kytyyyyyyyyk..', '..kyyyyyyyyyyk..', '..kyykkkkkkyyk..', '..kyyknnnnkyyk..', '..kyyknYYnkyyk..', '..kyyknnnnkyyk..', '..kyykkkkkkyyk..', '..kyyyyyyyyyyk..', '..kyyyyyyyyryk..', '..kkkkkkkkkkkk..', '................', '................'];
  ICONS['thornfox-burrow-door'] = ['........r.......', '......tttt......', '................', '.....kkkkkk.....', '....kknnnnkk....', '....knnnnnnk....', '...knnnnnnnnk...', '...knnnnnnnnk...', '...knnnnnnnnk...', '...knnnnnyynk...', '...knnnnnnnnk...', '...knnnnnnnnk...', '...knnnnnnnnk...', '...knnnnnnnnk...', '...kkkkkkkkkk...', '................'];
  ICONS['starmoth-star-chart'] = ['................', '................', '.yyyyyyyyyyyyyy.', '.yPPPPPPPPPPPPy.', '.yPPPPPPPwPrPPy.', '.yPPwPPPPPPrPPy.', '.yPPPPPPPPwPPPy.', '.yPPPPPPPPPPPPy.', '.yPPPPPwPPPPPPy.', '.yPPPPPPPPPPPPy.', '.yPPPwPPPPPPwPy.', '.yPPPPPPPPPPPPy.', '.yPPPPPPPPPPPPy.', '.yyyyyyyyyyyyyy.', '................', '................'];
  ICONS['starmoth-lamp-moth'] = ['................', '................', '.....k....k.....', '......k..k......', '..vmvmv..mvmvm..', '..mvmvmkkvmvmv..', '..vmvmvkkmvmvm..', '..mvmvmkkvmvmv..', '..vmvmvkkmvmvm..', '..mvmvmkkvmvmv..', '................', '.......ee.......', '.......yy.......', '................', '................', '................'];
  ICONS['ember-toast-warmer'] = ['................', '................', 'E..............E', '.EEEEEEEEEEEEEE.', '.EkoOkkoOkkoOkE.', '.EkyYkkyYkkyYkE.', '.EkyykkyykkyykE.', '.EkyykkyykkyykE.', '.EkyykkyykkyykE.', '.EkyykkyykkyykE.', '.EkyykkyykkyykE.', '.EkookkookkookE.', '.kNNNNNNNNNNNNk.', '.kkkkkkkkkkkkkk.', '................', '................'];
  ICONS['ember-antler-socks'] = ['................', '.NNNNNNNNNNNNNN.', '.nnnnnnnnnnnnnn.', '..E..E..E..E..E.', 'kyyyrrrRRRwwwkE.', 'krrrwwwyyyOOOk..', 'kyyyrrrRRRwwwk..', 'krrrwwwyyyOOOk..', 'kyyyrrrRRRwwwk..', 'krrrwwwyyyOOOk..', 'krrrwwwyyyOOOk..', 'kryywrryRROwwwk.', '.krrrwwwyyyOOOk.', '..kkkkkkkkkkkk..', '................', '................'];
  ICONS['tidewing-bottled-tide'] = ['................', '......knnk......', '......knnk......', '.....kEEEEk.....', '.....kkkkkk.....', '...kwwcccccck...', '...kwwccccuck...', '...kwwccccuck...', '...kwwcccccck...', '...kwwwwwwwwk...', '...kbcccbbbbk...', '...kbwbbbccbk...', '...kbbbbbbbbk...', '...kBBBBBBBBk...', '...kkkkkkkkkk...', '................'];
  ICONS['tidewing-gull-sentry'] = ['................', '................', '.........kkkkk..', '.........kwwwk..', '.........kwkwOOk', '..kkkkkkkkwwwk..', '..kwwwwwwkaaak..', '..ggggwwckk.....', '.GGgggwwcck.....', '.GGgggwwkbk.....', '..kkkkkkkkk.....', '.......yk.......', '.......yk.......', '.......yk.......', '......kykk......', '......kkkk......'];
  ICONS['ruinback-snail'] = paint16(function (a) { a.blob(7, 10, 4.5, 3.6, 'n'); a.blob(7, 10, 2, 1.6, 'N'); a.rect(1, 13, 13, 2, 'E'); a.rect(5, 2, 4, 5, 'g'); a.px(5, 1, 'g'); a.px(8, 1, 'g'); a.px(6, 4, 'Y'); a.line(13, 12, 13, 8, 'E'); a.px(13, 7, 'k'); });
  ICONS['acorn-sentinel'] = paint16(function (a) { a.blob(8, 10, 4, 4, 'o'); a.blob(8, 5, 5, 2, 'n'); a.rect(8, 1, 1, 2, 'N'); a.px(6, 9, 'k'); a.px(10, 9, 'k'); a.line(14, 5, 14, 15, 'n'); a.rect(13, 3, 3, 2, 't'); });
  ICONS['hushling'] = paint16(function (a) { a.blob(2, 6, 2, 4, 't'); a.blob(13, 6, 2, 4, 't'); a.blob(8, 10, 4.4, 4, 'h'); a.px(6, 9, 'k'); a.px(10, 9, 'k'); a.rect(8, 10, 1, 3, 'n'); });
  ICONS['forest-snail-tower'] = ICONS['ruinback-snail'];
  ICONS['forest-sentinel-cap'] = ICONS['acorn-sentinel'];
  ICONS['forest-hushling-sneeze'] = ICONS['hushling'];
  ICONS['forest-stone-nose'] = paint16(function (a) { a.blob(8, 9, 6, 5, 'g'); a.blob(8, 3, 5, 2, 't'); a.rect(4, 8, 3, 1, 'k'); a.rect(10, 8, 3, 1, 'k'); a.rect(7, 9, 2, 3, 'f'); a.rect(5, 13, 7, 1, 'k'); });
  ICONS['forest-glade-pool'] = paint16(function (a) { a.blob(8, 10, 6, 3.4, 'b'); a.rect(5, 9, 4, 1, 'c'); a.px(4, 3, 'Y'); a.px(8, 1, 'Y'); a.px(12, 4, 'Y'); a.px(10, 11, 'Y'); });
  ICONS['moss-warden'] = paint16(function (a) { a.blob(8, 9, 5.5, 5.5, 't'); a.blob(8, 8, 4, 3.6, 'h'); a.rect(5, 7, 2, 2, 'w'); a.rect(9, 7, 2, 2, 'w'); a.px(6, 8, 'k'); a.px(10, 8, 'k'); a.rect(6, 11, 4, 1, 'k'); a.rect(13, 4, 1, 8, 'g'); a.rect(12, 3, 3, 1, 'g'); });
  ICONS['fountain-newt'] = paint16(function (a) { a.blob(7, 11, 5.5, 2.6, 'G'); a.blob(7, 11.4, 4, 1.6, 'O'); a.blob(12, 9, 2.6, 2.2, 'G'); a.px(13, 8, 'w'); a.px(13, 9, 'k'); a.rect(2, 13, 4, 1, 'G'); a.px(4, 4, 'c'); a.px(8, 3, 'c'); a.px(11, 5, 'c'); });
  ICONS['lantern-moth'] = paint16(function (a) { a.blob(4, 5, 3.4, 3, 'p'); a.blob(12, 5, 3.4, 3, 'p'); a.blob(4, 5, 2, 1.6, 'e'); a.blob(12, 5, 2, 1.6, 'e'); a.rect(7, 4, 2, 6, 'G'); a.rect(6, 10, 4, 4, 'k'); a.rect(7, 11, 2, 2, 'Y'); a.px(7, 2, 'g'); a.px(9, 2, 'g'); });
  ICONS['garden-warden-trim'] = ICONS['moss-warden'];
  ICONS['garden-newt-splash'] = ICONS['fountain-newt'];
  ICONS['garden-moth-lost'] = ICONS['lantern-moth'];
  ICONS['garden-statue-hat'] = paint16(function (a) { a.blob(8, 4, 6, 2.6, 't'); a.blob(8, 3, 4, 1.6, 'h'); a.blob(11, 3, 2, 1.4, 'n'); a.px(11, 2, 'w'); a.blob(8, 8, 3, 2.6, 'g'); a.rect(5, 11, 6, 4, 'g'); a.rect(5, 11, 2, 4, 's'); a.px(7, 8, 'k'); a.px(9, 8, 'k'); });
  ICONS['garden-hall-doormat'] = paint16(function (a) { a.rect(2, 9, 12, 5, 'k'); a.rect(3, 9, 10, 4, 'n'); a.rect(3, 9, 10, 1, 'y'); for (var x = 4; x < 12; x += 2) a.rect(x, 11, 1, 2, 'E'); a.rect(1, 13, 14, 2, 'N'); a.px(3, 6, 't'); a.px(12, 7, 't'); });
  ICONS['garden-fountain-wish'] = paint16(function (a) { a.blob(8, 12, 7, 2.6, 'g'); a.blob(8, 12, 5.4, 1.6, 'b'); a.rect(7, 4, 2, 8, 'g'); a.rect(5, 5, 6, 1, 'g'); a.px(8, 2, 'c'); a.px(6, 3, 'c'); a.px(10, 3, 'c'); a.px(8, 0, 'Y'); a.px(12, 1, 'Y'); });
  ICONS['quay-maudie-fish-window'] = paint16(function (a) { a.rect(1, 2, 14, 12, 'k'); a.rect(2, 3, 12, 10, 'E'); for (var i = 3; i < 13; i += 3) { a.rect(i, 3, 1, 10, 'n'); a.rect(2, i, 12, 1, 'n'); } a.blob(8, 8, 3.6, 2, 'c'); a.rect(11, 7, 2, 2, 'c'); a.px(6, 7, 'k'); });
  ICONS['quay-nettle-map'] = paint16(function (a) { a.rect(1, 2, 14, 12, 'k'); a.rect(2, 3, 12, 10, 'E'); a.rect(3, 5, 4, 3, 'b'); a.rect(9, 9, 4, 3, 't'); a.rect(5, 10, 3, 1, 'n'); a.rect(10, 4, 3, 1, 'r'); a.blob(11, 6, 1.4, 1.2, 'y'); a.px(12, 6, 'O'); });
  ICONS['quay-brake-houdini-poster'] = paint16(function (a) { a.rect(3, 1, 10, 14, 'k'); a.rect(4, 2, 8, 12, 'E'); a.rect(5, 3, 6, 1, 'R'); a.blob(8, 8, 2.6, 2.4, 'w'); a.px(10, 8, 'O'); a.px(9, 7, 'k'); a.rect(5, 12, 6, 1, 'n'); a.px(7, 5, 'r'); });
  ICONS['orchard-dormouse'] = paint16(function (a) { a.blob(9, 10, 5.5, 4.2, 'n'); a.blob(13, 9, 3, 3, 'o'); a.blob(5, 8, 2.4, 2.4, 'n'); a.px(4, 8, 'k'); a.px(5, 10, 'q'); a.rect(10, 13, 2, 1, 'N'); a.px(12, 6, 'Y'); a.px(13, 5, 'Y'); });
  ICONS['scrumping-crow'] = paint16(function (a) { a.blob(7, 9, 5, 3.6, 'P'); a.blob(11, 6, 3, 2.6, 'P'); a.rect(13, 6, 3, 1, 'S'); a.px(11, 5, 'w'); a.rect(1, 8, 3, 2, 'P'); a.rect(6, 12, 1, 3, 'S'); a.rect(9, 12, 1, 3, 'S'); a.blob(14, 10, 1.6, 1.6, 'r'); });
  ICONS['hill-hare'] = paint16(function (a) { a.blob(7, 11, 5, 3.4, 's'); a.blob(12, 7, 2.6, 2.4, 's'); a.rect(10, 1, 2, 5, 'S'); a.rect(13, 2, 2, 4, 'S'); a.px(12, 7, 'k'); a.blob(2, 10, 1.4, 1.4, 'w'); a.rect(5, 14, 6, 1, 'S'); });
  ICONS['mill-sails-turn'] = paint16(function (a) { a.rect(5, 7, 6, 7, 'E'); a.rect(5, 5, 6, 2, 'B'); a.rect(7, 11, 2, 3, 'n'); a.line(8, 6, 1, 0, 'n'); a.line(8, 6, 15, 0, 'n'); a.line(8, 6, 1, 12, 'n'); a.line(8, 6, 15, 12, 'n'); a.px(2, 1, 'w'); a.px(14, 1, 'w'); a.px(2, 11, 'w'); a.px(14, 11, 'w'); a.blob(8, 6, 1, 1, 'N'); });
  ICONS['orchard-blossom-swirl'] = paint16(function (a) { a.blob(5, 6, 3, 3, 'q'); a.blob(11, 6, 3, 3, 'q'); for (var i = 0; i < 6; i++) a.rect(3 + i, 8 + i, 11 - i * 2, 1, 'q'); a.px(4, 5, 'w'); a.px(10, 5, 'w'); a.px(13, 12, 'Q'); a.px(2, 13, 'Q'); });
  ICONS['crow-polished-apple'] = paint16(function (a) { a.blob(8, 9, 5.4, 5, 'r'); a.blob(6, 7, 1.6, 1.4, 'w'); a.rect(8, 2, 1, 3, 'N'); a.blob(10, 3, 2, 1, 't'); a.px(7, 6, 'Y'); a.px(5, 6, 'y'); a.px(9, 6, 'y'); });
  ICONS['hare-shadow-race'] = paint16(function (a) { a.line(1, 14, 12, 3, 'G'); a.line(2, 14, 13, 3, 'G'); a.blob(9, 10, 4, 2.4, 's'); a.blob(13, 8, 2, 1.8, 's'); a.rect(12, 3, 1, 4, 'S'); a.rect(14, 4, 1, 3, 'S'); a.px(13, 8, 'k'); });
  ICONS['harvest-moon'] = paint16(function (a) { a.blob(8, 7, 6, 6, 'O'); a.blob(6, 5, 1.4, 1.2, 'i'); a.blob(10, 9, 1.6, 1.4, 'i'); a.rect(0, 13, 16, 3, 'T'); a.blob(3, 12, 2, 1.6, 't'); a.blob(13, 12, 2, 1.6, 't'); });
  ICONS['mill-cake-not-a-lie'] = paint16(function (a) { a.rect(2, 8, 12, 6, 'E'); a.rect(2, 7, 12, 2, 'w'); a.rect(2, 10, 12, 1, 'q'); a.rect(7, 3, 1, 4, 'e'); a.px(7, 2, 'Y'); a.blob(11, 5, 1.2, 1.2, 'r'); a.rect(1, 14, 14, 1, 'g'); });
  ICONS['quay-cat-treaty'] = paint16(function (a) { a.rect(2, 1, 12, 14, 'k'); a.rect(3, 2, 10, 12, 'E'); for (var i = 3; i < 10; i += 2) a.rect(4, i, 8, 1, 'n'); a.blob(9, 12, 1.6, 1.2, 'O'); a.px(7, 12, 'k'); a.px(5, 12, 'k'); a.px(6, 11, 'k'); });
  ICONS['rime-hart'] = paint16(function (a) {
    a.line(5, 6, 3, 2, 'c'); a.line(3, 2, 2, 0, 'w'); a.line(4, 4, 1, 3, 'c'); a.line(11, 6, 13, 2, 'c'); a.line(13, 2, 14, 0, 'w'); a.line(12, 4, 15, 3, 'c');
    a.blob(8, 10, 3.6, 3.8, 'c'); a.rect(7, 13, 3, 2, 'c'); a.px(8, 14, 'k'); a.px(5, 9, 'k'); a.px(11, 9, 'k'); a.px(8, 7, 'w'); a.px(7, 8, 'w'); a.px(4, 8, 'w'); a.px(12, 8, 'w'); a.px(2, 14, 'w'); a.px(14, 14, 'w');
  });
  ICONS['glacier-whale'] = paint16(function (a) {
    a.blob(7, 9, 5.2, 3.4, 'a'); a.rect(3, 9, 9, 2, 'w'); a.line(12, 6, 14, 3, 'a'); a.line(14, 3, 15, 5, 'a'); a.px(4, 7, 'k'); a.px(3, 8, 'k');
    a.px(5, 2, 'c'); a.px(6, 1, 'w'); a.px(6, 3, 'c'); a.rect(1, 13, 14, 2, 'c'); a.px(3, 13, 'w'); a.px(9, 14, 'w');
  });
  ICONS['ice-moth'] = paint16(function (a) {
    a.blob(4, 7, 3.2, 3.4, 'c'); a.blob(12, 7, 3.2, 3.4, 'c'); a.rect(7, 5, 2, 7, 'k'); a.rect(7, 6, 2, 5, 'w');
    a.px(7, 4, 'k'); a.px(8, 3, 'k'); a.px(10, 3, 'k'); a.px(9, 4, 'k'); a.px(3, 6, 'w'); a.px(13, 6, 'w'); a.px(4, 8, 'b'); a.px(12, 8, 'b'); a.px(2, 13, 'w'); a.px(13, 13, 'w');
  });
  ICONS['snow-wisp'] = paint16(function (a) {
    a.blob(8, 8, 4.6, 4.4, 'w'); a.blob(6, 11, 2.6, 2, 'c'); a.blob(11, 6, 2.4, 2, 'c'); a.px(6, 7, 'k'); a.px(10, 7, 'k'); a.px(8, 10, 'b'); a.px(2, 3, 'w'); a.px(14, 12, 'w'); a.px(13, 2, 'c'); a.px(3, 13, 'c');
  });
  ICONS['rim-thawed-teapot'] = paint16(function (a) {
    a.rect(4, 7, 8, 6, 'c'); a.rect(5, 6, 6, 1, 'k'); a.rect(7, 4, 2, 2, 'k'); a.rect(12, 8, 2, 3, 'k'); a.rect(2, 8, 2, 2, 'k'); a.rect(4, 13, 8, 1, 'k'); a.rect(5, 8, 2, 2, 'w'); a.px(8, 2, 'w'); a.px(9, 1, 'c'); a.px(7, 1, 'c');
  });
  ICONS['rim-ice-griffinwood'] = paint16(function (a) {
    a.rect(2, 2, 12, 12, 'k'); a.rect(3, 3, 10, 10, 'c'); a.rect(5, 6, 6, 5, 's'); a.rect(7, 4, 2, 3, 'S'); a.px(8, 3, 'y'); a.px(4, 11, 't'); a.px(11, 11, 't'); a.px(4, 4, 'w'); a.px(5, 4, 'w'); a.px(9, 8, 'r');
  });
  ICONS['rim-do-not-lick'] = paint16(function (a) {
    a.rect(7, 4, 2, 11, 'g'); a.rect(7, 4, 1, 11, 'w'); a.rect(3, 1, 10, 4, 'k'); a.rect(4, 2, 8, 2, 'y'); a.px(5, 3, 'r'); a.px(8, 3, 'r'); a.px(11, 3, 'r'); a.rect(6, 6, 4, 1, 'c');
  });
  ICONS['rim-mitten-colony'] = paint16(function (a) {
    a.blob(4, 10, 2.4, 3, 'r'); a.rect(3, 5, 2, 3, 'r'); a.blob(11, 9, 2.4, 3, 'b'); a.rect(10, 4, 2, 3, 'b'); a.blob(8, 13, 2.4, 2, 'y'); a.rect(7, 10, 2, 2, 'y'); a.px(3, 9, 'w'); a.px(11, 8, 'w');
  });
  ICONS['rim-hart-hoofprints'] = paint16(function (a) {
    a.px(3, 4, 'c'); a.px(4, 4, 'c'); a.px(3, 5, 'c'); a.px(4, 5, 'c'); a.px(9, 2, 'c'); a.px(10, 2, 'c'); a.px(9, 3, 'c'); a.px(10, 3, 'c'); a.px(12, 7, 'c'); a.px(13, 7, 'c'); a.px(12, 8, 'c'); a.px(13, 8, 'c');
    a.px(9, 11, 'c'); a.px(10, 11, 'c'); a.px(9, 12, 'c'); a.px(10, 12, 'c'); a.px(3, 10, 'c'); a.px(4, 10, 'c'); a.px(3, 11, 'c'); a.px(4, 11, 'c'); a.px(6, 13, 'w'); a.px(7, 7, 'w');
  });
  ICONS['rim-aurora-box'] = paint16(function (a) {
    a.rect(2, 3, 12, 8, 'k'); a.rect(3, 4, 10, 6, 'a'); a.rect(5, 5, 6, 1, 'k'); a.rect(7, 11, 2, 4, 'k'); a.rect(12, 1, 2, 3, 'u'); a.px(4, 8, 'h'); a.px(5, 8, 'h'); a.px(8, 8, 'u');
  });
  ICONS['rim-gate-reflection'] = paint16(function (a) {
    a.rect(3, 1, 10, 14, 'k'); a.rect(4, 2, 8, 12, 'c'); a.rect(7, 2, 1, 12, 'w'); a.rect(5, 5, 2, 5, 'a'); a.rect(9, 6, 2, 5, 'a'); a.px(5, 4, 'k'); a.px(9, 5, 'k');
  });
  ICONS['rim-inn-frozen-toast'] = ['................', '..kk......kk....', '.kyyk....kyyk...', '.kyyk....kyyk...', '.kwwk....kwwk...', '.kccck..kccck...', '.kcccckkcccck...', '..kcccccccck....', '...kcccccck.....', '....kkkkkk......', '................', '................', '................', '................', '................', '................'];
  ICONS['rim-inn-mitten-colony'] = ['................', '................', '.....kk.........', '....kPPk........', '....kPPkk.......', '....kPPPPk......', '....kPPPPk......', '.....kPPk.......', '.....kkkk.......', '.kk.............', 'kyyk............', 'kyyyk...........', '.kyyk...........', '..kk............', '................', '................'];
  ICONS['rim-obs-lens'] = ['................', '....kkkkkkkk....', '...kyyyyyyyyk...', '..kycccccccyk...', '.kycwwcccccgyk..', '.kycwcccccccyk..', '.kyccccccccgyk..', '.kyccccccccgyk..', '.kyccccccgggyk..', '..kyccccgggyk...', '...kyyyyyyyk....', '....kkkkkkk.....', '.....k..k.......', '....k....k......', '...k......k.....', '................'];
  ICONS['rim-obs-aurora-chart'] = ['................', 'kkkkkkkkkkkkkkk.', 'kwwwwwwwwwwwwwk.', 'kwggggggggggwwk.', 'kwwgggggggwwwwk.', 'kwwwwwwwwwwwwwk.', 'kwcccccccccccwk.', 'kwwcccccccwwwwk.', 'kwwwwwwwwwwwwwk.', 'kwpppppppppppwk.', 'kwwppppppwwwwwk.', 'kwwwwwwwwwwwwwk.', 'kkkkkkkkkkkkkkk.', '................', '................', '................'];
  ICONS['rim-obs-star-ice'] = ['................', '....kkkkkk......', '....kyyyyk......', '...kkkkkkkk.....', '..kcccwwcccck...', '..kccwwwwccck...', '..kcwwwwwwcck...', '..kccwwwwccck...', '..kcccwwcccck...', '..kcccccccccck..', '..kcccccccccck..', '...kkkkkkkkkk...', '................', '................', '................', '................'];
  ICONS['charms-floating-teacup'] = ['................', '.......c........', '......c.c.......', '.....c.c........', '.......y........', '......yyy.......', '................', '..kkkkkkkkk.....', '.kwwwwwwwwwk....', '.kwwBBBBBwwkkk..', '.kwwwwwwwwwkwwk.', '.kwwwwwwwwwkwwk.', '..kwwwwwwwkkkk..', '...kkwwwwkk.....', '....kkkkkk......', '................'];
  ICONS['charms-lesson-board'] = ['................', '.nnnnnnnnnnnnnn.', '.nTTTTTTTTTTTTn.', '.nTwwwwTwTTTTTn.', '.nTwTTTTwTTTTTn.', '.nTwwwTTwTTTTTn.', '.nTwTTTTwTTTTTn.', '.nTwTTTTwTwwwTn.', '.nTTTTTTTTwTTTn.', '.nTcccccTTwTTTn.', '.nTTTTTTTTTTTTn.', '.nnnnnnnnnnnnnn.', '.nNwwNeeNNNNNNn.', '.nnnnnnnnnnnnnn.', '................', '................'];
  ICONS['charms-midnight-quill'] = ['................', '..............uu', '............uuuw', '..........uuwwww', '........uuwwwww.', '.......uwwwwww..', '......uwwwwww...', '.....NwwwwwB....', '....NNwwBBB.....', '...NN..BB.......', '..NN............', '.kN...kkkkk.....', '.kk..kPPPPPk....', '....kPBBBBBPk...', '....kPPPPPPPk...', '.....kkkkkkk....'];
  ICONS['beasts-feed-chart'] = ['..kkkkkkkkkkkk..', '..kEEEEEEEEEEk..', '..kEkkkkkkkkEk..', '..kEEEEEEEEEEk..', '..kEtkEkkkkkEk..', '..kEtkEEEEEEEk..', '..kEEEEEEEEEEk..', '..kEnkEkkkkkEk..', '..kEnkEEEEEEEk..', '..kEEEEEEEEEEk..', '..kEckEkkkkkEk..', '..kEckEEEEEEEk..', '..kEEEEEEEEEEk..', '..kEEEEEEEEEEk..', '..kkkkkkkkkkkk..', '................'];
  ICONS['beasts-welly-doorbell'] = ['................', '....hhhhhh......', '....hththh......', '....kTTTTk......', '....kttttk......', '....kttttk......', '....kttnnk......', '....kttnNk......', '....kttnnk......', '....kttttkk.....', '....kttttttkk...', '...kttttttttttk.', '...kttttttttttk.', '...kTTTTTTTTTTk.', '...kkkkkkkkkkkk.', '................'];
  ICONS['beasts-snore-chorus'] = ['................', '.........c.c....', '........cc.cc...', '.......c........', '..hh............', '.htthh..........', 'httkttTTTTt.....', '.TttttttTTTtt...', '.TTttttTTtttt...', '.TTTTTTTTTTTT.nn', '..TTTTTTTTTTTnno', '..ssssssssssss..', '...kkkkkkkkkk...', '................', '................', '................'];
  ICONS['snow-kitsune'] = paint16(function (a) {
    a.blob(6, 10, 3.6, 2.6, 'w'); a.rect(3, 12, 2, 3, 'a'); a.rect(7, 12, 2, 3, 'a');
    a.blob(3, 7, 2, 1.8, 'w'); a.px(1, 5, 'w'); a.px(3, 4, 'w'); a.px(2, 7, 'k'); a.px(1, 8, 'k');
    a.line(9, 9, 12, 4, 'c'); a.line(10, 10, 14, 6, 'w'); a.line(10, 11, 15, 9, 'c'); a.px(12, 3, 'u'); a.px(14, 5, 'v'); a.px(15, 8, 'u');
  });
  ICONS['rim-fox-tail-count'] = paint16(function (a) {
    a.blob(5, 10, 3, 2.2, 'w'); a.px(2, 8, 'w'); a.px(3, 7, 'w'); a.px(3, 9, 'k');
    a.line(8, 9, 11, 3, 'c'); a.line(9, 10, 13, 5, 'w'); a.line(9, 11, 14, 8, 'c');
    a.px(11, 2, 'u'); a.px(13, 4, 'v'); a.px(14, 7, 'u'); a.px(1, 13, 'w'); a.px(14, 13, 'c');
  });
  ICONS['rim-room1-frost-pillow'] = paint16(function (a) {
    a.rect(2, 6, 12, 7, 'k'); a.rect(3, 7, 10, 5, 'w'); a.rect(6, 8, 4, 2, 'c'); a.rect(11, 2, 3, 4, 'y'); a.px(12, 3, 'k'); a.px(12, 4, 'k');
  });
  ICONS['rim-room1-window-frost'] = paint16(function (a) {
    a.rect(2, 1, 12, 14, 'k'); a.rect(3, 2, 10, 12, 'a'); a.rect(7, 2, 2, 12, 'k'); a.rect(3, 7, 10, 2, 'k'); a.px(4, 3, 'w'); a.px(4, 4, 'w'); a.px(4, 5, 'w'); a.px(5, 4, 'w'); a.px(6, 3, 'w'); a.px(6, 5, 'w'); a.px(11, 12, 'w'); a.px(12, 11, 'w');
  });
  ICONS['rim-room2-blanket-fort'] = paint16(function (a) {
    a.blob(8, 10, 6, 4.6, 'r'); a.rect(2, 11, 4, 4, 'b'); a.rect(10, 11, 4, 4, 'y'); a.rect(6, 10, 4, 5, 'k'); a.px(7, 11, 'w'); a.px(9, 11, 'w'); a.px(8, 3, 'y');
  });
  ICONS['rim-room2-kettle-lullaby'] = paint16(function (a) {
    a.blob(7, 10, 4.4, 3.6, 'g'); a.rect(10, 8, 4, 2, 'k'); a.rect(5, 5, 4, 2, 'k'); a.rect(3, 14, 10, 1, 'k'); a.px(6, 2, 'w'); a.px(8, 1, 'c'); a.px(10, 2, 'w'); a.px(5, 9, 'w');
  });
  ICONS['cog-beetle'] = paint16(function (a) { a.blob(8,9,4.4,3.4,'y'); a.rect(4,8,8,1,'Y'); a.rect(7,5,2,2,'r'); a.px(5,12,'o'); a.px(8,13,'o'); a.px(11,12,'o'); a.px(3,10,'o'); a.px(13,10,'o'); a.px(8,2,'y'); });
  ICONS['chime-wren'] = paint16(function (a) { a.blob(8,9,3.6,3,'y'); a.blob(5,6,2,1.8,'Y'); a.px(3,6,'o'); a.px(2,6,'o'); a.px(5,5,'k'); a.rect(7,10,2,2,'y'); a.px(8,11,'k'); a.px(10,12,'o'); a.px(7,13,'o'); });
  ICONS['sprocket-snail'] = paint16(function (a) { a.blob(9,8,3.6,3.4,'y'); a.blob(9,8,1.6,1.4,'b'); a.rect(2,12,9,2,'o'); a.px(2,10,'o'); a.px(2,9,'o'); a.px(1,8,'k'); a.px(3,8,'k'); });
  ICONS['court-fountain-mutters'] = paint16(function (a) { a.rect(3,12,10,2,'g'); a.rect(5,9,6,3,'c'); a.rect(7,6,2,3,'c'); a.px(8,3,'w'); a.px(7,4,'w'); a.px(9,4,'w'); a.px(6,5,'w'); a.px(10,5,'w'); a.rect(2,14,12,1,'k'); });
  ICONS['court-lost-property'] = paint16(function (a) { a.blob(8,7,4,3.4,'g'); a.rect(4,8,8,2,'g'); a.px(8,2,'r'); a.px(8,3,'r'); a.rect(6,6,4,2,'k'); a.rect(5,11,6,1,'t'); a.rect(5,12,1,3,'t'); a.rect(10,12,1,3,'t'); });
  ICONS['court-sparrow-exams'] = paint16(function (a) { a.rect(2,10,12,4,'w'); a.rect(2,10,12,1,'k'); a.blob(8,7,2.6,2.2,'t'); a.px(10,6,'k'); a.px(11,7,'o'); a.px(6,9,'t'); a.px(9,9,'t'); a.rect(4,12,6,1,'g'); });
  ICONS['common-ember-toast-plate'] = paint16(function (a) { a.blob(8,10,6,2.4,'w'); a.rect(4,6,3,4,'y'); a.rect(8,5,3,5,'y'); a.rect(5,6,1,1,'o'); a.rect(9,6,1,1,'o'); a.rect(2,12,12,1,'k'); });
  ICONS['common-ember-toast-clock'] = paint16(function (a) { a.blob(8,8,5.4,5.4,'w'); a.rect(7,3,2,6,'k'); a.rect(8,8,3,1,'k'); a.rect(7,4,2,2,'y'); a.rect(2,14,12,1,'k'); });
  ICONS['common-tidewing-conch'] = paint16(function (a) { a.blob(8,8,4,3.4,'p'); a.blob(9,8,2,1.8,'w'); a.rect(3,12,10,2,'c'); a.px(12,5,'p'); a.px(13,4,'p'); });
  ICONS['common-tidewing-tide-chart'] = paint16(function (a) { a.rect(2,2,12,12,'t'); a.rect(3,3,10,10,'w'); a.line(3,9,6,6,'b'); a.line(6,6,9,10,'b'); a.line(9,10,13,5,'b'); a.px(12,4,'y'); });
  ICONS['common-thornfox-acorn-jar'] = paint16(function (a) { a.rect(4,3,8,2,'t'); a.rect(5,5,6,9,'c'); a.blob(8,11,2.6,2.4,'o'); a.blob(8,8,1.6,1.4,'o'); a.rect(5,14,6,1,'k'); });
  ICONS['common-thornfox-wanted-biscuit'] = paint16(function (a) { a.rect(3,2,10,12,'y'); a.rect(4,3,8,10,'w'); a.blob(8,9,2,1.8,'t'); a.px(6,7,'t'); a.px(10,7,'t'); a.px(8,5,'t'); });
  ICONS['common-starmoth-star-jar'] = paint16(function (a) { a.rect(5,3,6,2,'t'); a.rect(4,5,8,9,'c'); a.px(8,8,'y'); a.px(7,9,'y'); a.px(9,9,'y'); a.px(8,10,'y'); a.px(8,7,'w'); });
  ICONS['common-starmoth-orrery'] = paint16(function (a) { a.blob(8,8,2,2,'y'); a.blob(8,8,6,3,'c'); a.px(3,8,'w'); a.px(13,8,'w'); a.px(8,4,'w'); a.px(8,12,'w'); a.rect(5,13,6,1,'k'); });
  ICONS['clock-lost-minutes'] = paint16(function (a) { a.rect(5,3,6,2,'t'); a.rect(4,5,8,9,'c'); a.blob(8,10,2.2,2.2,'w'); a.px(8,9,'k'); a.px(8,10,'k'); a.px(9,10,'k'); });
  ICONS['clock-pendulum-thought'] = paint16(function (a) { a.rect(8,1,1,9,'g'); a.blob(8,12,2.8,2.4,'y'); a.px(8,11,'Y'); a.rect(5,1,7,1,'k'); });
  ICONS['clock-spare-hours'] = paint16(function (a) { a.rect(2,2,12,12,'t'); a.rect(4,4,8,3,'T'); a.rect(4,8,8,3,'T'); a.px(8,5,'y'); a.px(8,9,'y'); a.rect(3,13,10,1,'k'); });
  ICONS['clock-cog-fern'] = paint16(function (a) { a.rect(5,10,6,4,'o'); a.blob(5,6,2.2,2.2,'y'); a.blob(11,6,2.2,2.2,'y'); a.blob(8,3,2.2,2.2,'y'); a.rect(8,5,1,5,'g'); });
  ICONS['clock-guardian-key'] = paint16(function (a) { a.blob(5,5,3,3,'y'); a.rect(5,5,2,2,'k'); a.rect(7,7,2,7,'y'); a.rect(9,11,3,1,'y'); a.rect(9,13,2,1,'y'); });
  ICONS['clock-mainspring'] = paint16(function (a) { a.blob(8,8,5.4,5.4,'y'); a.blob(8,8,3.8,3.8,'k'); a.blob(8,8,2.6,2.6,'y'); a.blob(8,8,1.2,1.2,'k'); a.px(8,8,'w'); });
  ICONS['eyepatch-gull'] = paint16(function (a) { a.blob(8,9,4.4,3,'w'); a.blob(5,6,2.4,2,'w'); a.rect(10,8,4,2,'g'); a.px(2,6,'O'); a.px(3,6,'O'); a.rect(4,5,3,1,'k'); a.px(5,6,'k'); a.px(7,12,'O'); a.px(9,12,'O'); });
  ICONS['wreck-octopus'] = paint16(function (a) { a.rect(1,12,14,3,'b'); a.blob(8,7,3.6,3.4,'q'); a.px(6,6,'k'); a.px(10,6,'k'); a.px(4,10,'q'); a.px(3,11,'q'); a.px(12,10,'q'); a.px(13,11,'q'); a.px(6,11,'Q'); a.px(10,11,'Q'); });
  ICONS['lantern-crab'] = paint16(function (a) { a.blob(8,11,4,2.4,'r'); a.px(4,9,'r'); a.px(12,9,'r'); a.px(3,8,'R'); a.px(13,8,'R'); a.px(7,9,'k'); a.px(9,9,'k'); a.rect(7,2,2,1,'k'); a.rect(6,3,4,4,'y'); a.px(7,4,'Y'); a.rect(8,7,1,2,'k'); });
  ICONS['parrot-quartermaster'] = paint16(function (a) { a.blob(8,8,3.4,4.4,'t'); a.blob(8,4,2.4,2.2,'r'); a.px(10,4,'k'); a.px(11,5,'y'); a.px(11,6,'y'); a.rect(5,9,2,4,'b'); a.rect(7,13,2,2,'y'); a.rect(10,10,4,4,'w'); a.rect(10,10,4,1,'n'); });
  ICONS['skate-hare'] = paint16(function (a) { a.blob(8,9,3.6,3,'w'); a.blob(11,6,2,1.8,'w'); a.rect(10,1,1,4,'w'); a.rect(12,1,1,4,'w'); a.px(12,6,'k'); a.rect(3,13,10,1,'g'); a.px(5,12,'k'); a.px(10,12,'k'); });
  ICONS['pir-wreck-bell'] = paint16(function (a) { a.rect(1,12,14,3,'b'); a.blob(8,8,3.6,3.4,'y'); a.rect(4,10,8,2,'y'); a.rect(7,3,2,2,'o'); a.px(8,12,'o'); a.px(13,4,'w'); a.px(2,5,'w'); });
  ICONS['pir-wreck-figurehead'] = paint16(function (a) { a.rect(1,10,14,5,'b'); a.blob(8,7,3,3.2,'n'); a.rect(6,3,4,2,'N'); a.px(7,7,'k'); a.px(9,7,'k'); a.px(8,9,'R'); a.rect(1,10,14,1,'c'); });
  ICONS['pir-bottle-letter'] = paint16(function (a) { a.rect(1,12,14,3,'b'); a.rect(4,6,8,5,'u'); a.rect(12,7,2,3,'u'); a.rect(14,7,1,3,'n'); a.rect(5,7,5,3,'E'); a.px(6,8,'k'); a.px(8,8,'k'); });
  ICONS['pir-plank-sign'] = paint16(function (a) { a.rect(7,8,2,7,'n'); a.rect(2,3,12,6,'n'); a.rect(3,4,10,4,'E'); a.rect(4,5,8,1,'k'); a.rect(5,7,6,1,'g'); });
  ICONS['pir-x-marks-wrong'] = paint16(function (a) { a.rect(1,1,14,14,'E'); a.blob(8,8,4.4,3,'N'); a.line(4,4,12,12,'r'); a.line(12,4,4,12,'r'); a.rect(7,7,3,2,'w'); });
  ICONS['pir-nest-gull'] = paint16(function (a) { a.rect(1,13,14,2,'b'); a.rect(7,5,2,9,'n'); a.rect(4,6,8,2,'N'); a.blob(8,3,2.4,1.8,'w'); a.px(7,3,'k'); a.px(10,3,'O'); });
  ICONS['pir-deck-tea-cannon'] = paint16(function (a) { a.rect(2,11,12,3,'n'); a.blob(5,12,2,2,'N'); a.blob(11,12,2,2,'N'); a.rect(3,7,11,4,'G'); a.blob(13,9,2,2,'k'); a.px(13,9,'t'); a.px(14,7,'h'); a.px(14,6,'g'); });
  ICONS['pir-deck-knitted-flag'] = paint16(function (a) { a.rect(2,1,1,14,'n'); a.rect(3,2,11,8,'k'); a.blob(8,5,2.6,2.4,'w'); a.px(7,5,'k'); a.px(9,5,'k'); a.px(6,3,'w'); a.px(10,3,'w'); a.px(8,7,'q'); a.blob(14,10,1.4,1.4,'r'); });
  ICONS['pir-cabin-five-sleeves'] = paint16(function (a) { a.rect(5,4,6,8,'r'); a.rect(1,4,4,2,'b'); a.rect(11,4,4,2,'t'); a.rect(1,8,4,2,'y'); a.rect(11,8,4,2,'p'); a.rect(6,12,4,3,'w'); a.rect(6,2,4,2,'r'); });
  ICONS['pir-cabin-mane-brush'] = paint16(function (a) { a.blob(5,6,3.4,4,'c'); a.blob(5,6,2.6,3.2,'b'); a.rect(4,10,2,4,'g'); a.rect(9,4,5,3,'g'); a.rect(10,7,1,1,'O'); a.rect(12,7,1,1,'O'); a.rect(11,7,3,7,'n'); });
  ICONS['pir-tavern-octopus-wins'] = paint16(function (a) { a.rect(1,11,14,2,'n'); a.blob(8,6,3,3,'q'); a.px(7,5,'k'); a.px(9,5,'k'); a.line(5,8,2,10,'q'); a.line(11,8,14,10,'q'); a.line(6,9,4,11,'q'); a.line(10,9,12,11,'q'); a.rect(2,10,2,1,'s'); a.rect(12,10,2,1,'s'); });
  ICONS['pir-tavern-shanty-board'] = paint16(function (a) { a.rect(2,2,12,11,'n'); a.rect(3,3,10,9,'E'); a.rect(4,4,7,1,'k'); a.rect(4,6,8,1,'g'); a.rect(4,8,5,1,'g'); a.px(11,9,'r'); a.px(12,10,'r'); });
  ICONS['pir-cave-echo'] = paint16(function (a) { a.rect(0,0,16,16,'P'); a.blob(8,9,5,5,'k'); a.px(8,6,'w'); a.px(10,7,'w'); a.px(12,8,'w'); a.px(11,10,'g'); a.px(9,12,'g'); });
  ICONS['pir-cave-treasure'] = paint16(function (a) { a.rect(2,8,12,6,'n'); a.rect(2,6,12,3,'N'); a.rect(2,8,12,1,'y'); a.rect(7,8,2,3,'y'); a.px(5,5,'y'); a.px(8,4,'Y'); a.px(11,5,'y'); a.px(6,4,'y'); });
  ICONS['pir-lies-painted-moon'] = paint16(function (a) { a.rect(2,1,12,13,'n'); a.rect(3,2,10,11,'P'); a.blob(8,7,3.4,3.4,'e'); a.blob(9,6,1,1,'E'); a.px(6,8,'E'); a.px(4,3,'w'); a.px(12,11,'w'); });
  ICONS['pir-lies-logbook'] = paint16(function (a) { a.rect(2,2,12,12,'L'); a.rect(3,3,10,10,'E'); a.rect(4,5,3,1,'k'); a.rect(4,7,6,1,'k'); a.rect(4,9,6,1,'r'); a.rect(4,10,6,1,'r'); a.rect(8,4,1,7,'g'); });
  ICONS['rim-lake-grocery-eights'] = paint16(function (a) { a.rect(0,0,16,16,'c'); a.blob(5,8,3,3,'m'); a.blob(11,8,3,3,'m'); a.blob(5,8,2,2,'c'); a.blob(11,8,2,2,'c'); a.px(8,8,'B'); a.px(4,4,'w'); a.px(12,12,'w'); });
  ICONS['rim-lake-waving-fish'] = paint16(function (a) { a.rect(0,0,16,16,'c'); a.blob(8,9,4,2.4,'O'); a.px(12,7,'O'); a.px(13,6,'O'); a.px(12,11,'O'); a.px(6,8,'k'); a.px(9,6,'i'); a.px(10,5,'i'); a.rect(1,3,14,1,'w'); });
  ICONS['rim-aurora-snag'] = paint16(function (a) { a.rect(0,0,16,16,'P'); a.line(0,4,15,2,'h'); a.line(0,5,9,4,'u'); a.line(9,4,10,9,'u'); a.rect(9,8,3,6,'T'); a.rect(10,6,1,3,'T'); a.px(3,9,'w'); a.px(13,11,'w'); });
  ICONS['rim-shrine-offering'] = paint16(function (a) { a.rect(3,4,10,2,'R'); a.rect(4,6,1,8,'R'); a.rect(11,6,1,8,'R'); a.blob(8,12,3,1.6,'g'); a.px(7,11,'n'); a.rect(9,10,2,2,'r'); });
  ICONS['rim-shrine-five-candles'] = paint16(function (a) { a.rect(2,6,12,8,'g'); a.rect(3,9,1,3,'w'); a.rect(5,9,1,3,'w'); a.rect(7,9,1,3,'w'); a.rect(9,9,1,3,'w'); a.rect(11,9,1,3,'w'); a.px(3,8,'O'); a.px(5,8,'O'); a.px(7,8,'O'); a.px(9,8,'O'); a.px(11,8,'O'); a.rect(13,9,1,3,'G'); });
  ICONS['rune-moth'] = paint16(function (a) { a.blob(5,8,3.4,3,'p'); a.blob(11,8,3.4,3,'p'); a.rect(7,4,2,9,'k'); a.px(4,7,'Y'); a.px(12,7,'Y'); a.px(5,9,'h'); a.px(11,9,'h'); });
  ICONS['chord-cricket'] = paint16(function (a) { a.blob(8,10,4,2.2,'G'); a.blob(11,8,2,1.8,'G'); a.px(12,7,'k'); a.line(13,6,15,2,'g'); a.line(6,11,3,14,'G'); a.line(9,11,8,14,'G'); a.px(3,3,'Y'); a.px(5,2,'Y'); });
  ICONS['glass-snail'] = paint16(function (a) { a.rect(2,12,12,2,'s'); a.blob(9,8,3.6,3.6,'c'); a.blob(9,8,1.6,1.6,'w'); a.rect(3,11,8,2,'S'); a.px(3,9,'k'); a.rect(3,10,1,2,'S'); });
  ICONS['maze-hedgehog'] = paint16(function (a) { a.blob(8,10,5,3.2,'N'); a.px(4,8,'n'); a.px(6,7,'n'); a.px(9,7,'n'); a.px(11,8,'n'); a.blob(13,11,1.8,1.6,'s'); a.px(14,10,'k'); a.px(15,11,'k'); });
  ICONS['runes-sulking-desk'] = paint16(function (a) { a.rect(2,7,12,3,'n'); a.rect(3,10,2,5,'N'); a.rect(11,10,2,5,'N'); a.px(5,8,'h'); a.px(8,8,'h'); a.px(11,8,'h'); a.rect(6,4,4,1,'k'); a.px(5,3,'k'); });
  ICONS['runes-chalk-riddle'] = paint16(function (a) { a.rect(1,2,14,10,'G'); a.rect(2,3,12,8,'k'); a.rect(3,4,8,1,'w'); a.rect(3,6,6,1,'w'); a.px(11,8,'w'); a.rect(5,12,1,3,'n'); a.rect(10,12,1,3,'n'); });
  ICONS['runes-lost-vowel'] = paint16(function (a) { a.rect(1,1,8,14,'n'); a.rect(2,3,6,2,'r'); a.rect(2,7,6,2,'b'); a.rect(2,11,6,2,'G'); a.rect(10,5,4,1,'Y'); a.rect(10,5,1,6,'Y'); a.rect(10,8,3,1,'Y'); a.rect(10,10,4,1,'Y'); });
  ICONS['music-shy-tuba'] = paint16(function (a) { a.blob(9,6,4,4,'y'); a.blob(9,6,2.4,2.4,'o'); a.rect(5,9,3,5,'y'); a.rect(4,13,6,2,'o'); a.px(3,4,'k'); a.px(13,12,'k'); });
  ICONS['music-metronome-nap'] = paint16(function (a) { a.rect(4,13,8,2,'n'); a.rect(5,5,6,8,'N'); a.rect(6,2,4,3,'N'); a.line(8,12,11,4,'y'); a.px(12,2,'w'); a.px(13,1,'w'); });
  ICONS['music-harp-hums'] = paint16(function (a) { a.line(3,14,3,3,'y'); a.line(3,3,12,1,'y'); a.line(12,1,13,14,'y'); a.line(3,14,13,14,'y'); a.line(5,4,5,14,'w'); a.line(7,3,7,14,'w'); a.line(9,2,9,14,'w'); a.line(11,2,11,14,'w'); });
  ICONS['green-grumpy-fern'] = paint16(function (a) { a.rect(5,11,6,4,'r'); a.blob(8,8,4,3,'G'); a.blob(6,6,2,2,'g'); a.blob(10,6,2,2,'g'); a.px(7,8,'k'); a.px(9,8,'k'); a.rect(7,10,2,1,'k'); });
  ICONS['green-tomato-confession'] = paint16(function (a) { a.blob(8,9,5,4.4,'r'); a.blob(6,7,1.6,1.4,'w'); a.rect(7,3,2,2,'G'); a.px(6,4,'G'); a.px(10,4,'G'); a.px(7,9,'k'); a.px(10,9,'k'); a.rect(8,11,2,1,'k'); });
  ICONS['green-weather-dome'] = paint16(function (a) { a.blob(8,8,5,6,'c'); a.rect(3,13,10,2,'n'); a.blob(8,5,2.6,1.4,'w'); a.px(7,7,'b'); a.px(9,8,'b'); a.px(8,9,'b'); a.rect(8,11,1,2,'G'); a.px(7,10,'G'); });
  ICONS['maze-centre-sundial'] = paint16(function (a) { a.rect(0,0,16,16,'G'); a.rect(2,2,12,12,'g'); a.blob(8,9,3.6,2.4,'s'); a.line(8,9,11,5,'k'); a.rect(7,12,3,2,'S'); });
  ICONS['maze-signpost-lies'] = paint16(function (a) { a.rect(7,4,2,11,'n'); a.rect(1,3,6,2,'E'); a.rect(9,5,6,2,'E'); a.rect(2,8,5,2,'E'); a.rect(9,10,5,2,'E'); a.px(1,4,'k'); a.px(14,6,'k'); });
  ICONS['maze-topiary-wink'] = paint16(function (a) { a.blob(8,9,5,4,'G'); a.blob(11,5,2.6,2.4,'G'); a.blob(4,6,3,2,'g'); a.rect(11,5,2,1,'k'); a.px(13,6,'y'); a.rect(6,13,1,2,'n'); a.rect(10,13,1,2,'n'); });
  ICONS['study-globe-spin'] = paint16(function (a) { a.blob(8,7,5,5,'b'); a.blob(6,6,2,2,'G'); a.blob(10,9,2,1.4,'G'); a.px(11,4,'y'); a.rect(7,12,2,2,'n'); a.rect(4,14,8,1,'n'); });
  ICONS['study-ladder-shelf'] = paint16(function (a) { a.rect(1,1,14,14,'n'); a.rect(2,3,10,2,'r'); a.rect(2,7,10,2,'b'); a.rect(2,11,10,2,'G'); a.line(10,1,14,15,'y'); a.line(12,1,15,12,'y'); });
  ICONS['quarters-tiny-crown'] = paint16(function (a) { a.rect(3,4,2,11,'n'); a.rect(1,13,14,2,'r'); a.rect(2,1,4,2,'y'); a.px(2,0,'y'); a.px(4,0,'y'); a.px(5,0,'y'); a.px(3,1,'r'); });
  ICONS['quarters-guard-bear'] = paint16(function (a) { a.blob(8,10,4,3.6,'o'); a.blob(8,5,3,2.6,'o'); a.px(5,3,'o'); a.px(11,3,'o'); a.rect(5,2,6,2,'s'); a.px(7,5,'k'); a.px(9,5,'k'); a.rect(2,14,12,1,'n'); });
  ICONS['wisp-crab'] = paint16(function (a) { a.blob(7,11,4,2.4,'r'); a.px(3,10,'R'); a.px(11,10,'R'); a.px(6,9,'k'); a.px(8,9,'k'); a.line(10,10,13,3,'n'); a.blob(13,3,1.6,1.6,'H'); a.px(13,3,'Y'); });
  ICONS['cay-headstone-pun'] = paint16(function (a) { a.rect(0,13,16,3,'E'); a.rect(7,4,2,10,'n'); a.rect(2,4,11,4,'N'); a.rect(12,5,2,2,'N'); a.rect(3,5,7,1,'w'); a.rect(4,9,9,3,'N'); a.rect(5,10,5,1,'w'); });
  ICONS['coin-crab'] = paint16(function (a) { a.blob(8,11,4,2.4,'r'); a.px(3,10,'R'); a.px(12,10,'R'); a.px(6,9,'k'); a.px(9,9,'k'); a.blob(8,6,3,1.4,'y'); a.px(8,6,'N'); });
  ICONS['tick-beetle'] = paint16(function (a) { a.blob(8,9,4.4,4.4,'y'); a.blob(8,9,3.4,3.4,'w'); a.line(8,9,8,6,'k'); a.line(8,9,10,9,'k'); a.px(8,3,'k'); a.px(3,12,'k'); a.px(13,12,'k'); });
  ICONS['cog-moth'] = paint16(function (a) { a.blob(4,7,3,3,'y'); a.blob(12,7,3,3,'y'); a.blob(4,7,1.2,1.2,'N'); a.blob(12,7,1.2,1.2,'N'); a.rect(7,5,2,8,'n'); a.px(6,3,'k'); a.px(9,3,'k'); });
  ICONS['gear-teacup-conveyor'] = paint16(function (a) { a.rect(0,12,16,2,'k'); a.rect(4,7,7,5,'w'); a.rect(11,8,2,2,'w'); a.blob(7,6,1.6,1.4,'E'); a.px(6,4,'E'); a.px(8,4,'E'); a.px(7,6,'k'); });
  ICONS['gear-pell-windup'] = paint16(function (a) { a.rect(5,5,6,8,'y'); a.rect(6,2,4,3,'y'); a.px(7,3,'k'); a.px(9,3,'k'); a.rect(11,8,3,1,'N'); a.rect(13,6,1,5,'N'); a.rect(5,13,2,2,'N'); a.rect(9,13,2,2,'N'); });
  ICONS['clocks-tuesday-twice'] = paint16(function (a) { a.blob(5,8,4,4,'y'); a.blob(5,8,3,3,'w'); a.blob(11,8,4,4,'y'); a.blob(11,8,3,3,'w'); a.line(5,8,5,6,'k'); a.line(11,8,11,6,'k'); a.line(5,8,7,8,'k'); a.line(11,8,13,8,'k'); });
  ICONS['clocks-cuckoo-strike'] = paint16(function (a) { a.rect(3,3,10,12,'n'); a.rect(2,2,12,2,'N'); a.rect(6,6,4,4,'k'); a.blob(8,8,1.6,1.4,'Y'); a.px(10,8,'r'); a.rect(11,4,1,6,'E'); a.rect(10,3,4,2,'w'); });
  ICONS['home-hoot-teapot'] = paint16(function (a) { a.blob(8,9,5,4.5,'u'); a.blob(8,10,3,3,'E'); a.rect(4,3,2,3,'u'); a.rect(10,3,2,3,'u'); a.px(6,7,'y'); a.px(10,7,'y'); a.px(7,7,'k'); a.px(9,7,'k'); a.px(8,9,'O'); a.rect(13,8,2,1,'u'); a.rect(1,8,1,4,'u'); a.rect(7,3,2,1,'d'); });
  ICONS['home-letter-sorter'] = paint16(function (a) { a.rect(2,6,12,8,'n'); a.rect(2,6,12,1,'o'); a.rect(5,2,6,3,'y'); a.rect(6,4,4,2,'o'); a.rect(3,10,2,3,'k'); a.rect(6,10,2,3,'k'); a.rect(9,10,2,3,'k'); a.rect(12,8,2,2,'y'); a.rect(7,1,2,2,'w'); a.px(7,1,'r'); });
  ICONS['quay-not-sinking'] = paint16(function (a) { a.rect(0,13,16,3,'b'); a.blob(8,11,5,1.6,'n'); a.rect(3,11,11,1,'g'); a.rect(8,1,1,10,'o'); a.rect(9,2,5,6,'w'); a.px(11,4,'c'); a.rect(9,1,3,1,'r'); });
  ICONS['quay-heron-blink'] = paint16(function (a) { a.rect(7,10,2,6,'N'); a.rect(7,7,1,3,'y'); a.rect(9,7,1,3,'y'); a.blob(8,6,3,2,'g'); a.rect(10,1,1,5,'w'); a.rect(10,1,3,2,'w'); a.rect(13,1,3,1,'o'); a.rect(11,1,2,1,'G'); });
  ICONS['quay-cat-in-charge'] = paint16(function (a) { a.rect(1,1,14,9,'w'); a.rect(1,1,14,1,'s'); a.rect(3,4,10,2,'R'); a.rect(7,10,2,2,'n'); a.blob(8,13,3,2,'k'); a.px(6,11,'k'); a.px(10,11,'k'); a.px(7,12,'h'); a.px(9,12,'h'); });
  ICONS['quay-scarecrow-back'] = paint16(function (a) { a.rect(7,8,2,8,'n'); a.rect(2,9,12,1,'N'); a.rect(5,8,6,5,'b'); a.blob(8,5,2.4,2.2,'E'); a.px(7,5,'k'); a.px(9,5,'k'); a.rect(4,2,8,1,'y'); a.rect(6,0,4,2,'Y'); a.px(10,1,'q'); });
  ICONS['cellar-chocolate-coins'] = paint16(function (a) { a.blob(6,11,3.4,2,'y'); a.blob(10,9,3.4,2,'y'); a.blob(8,6,3.4,2,'y'); a.px(11,8,'n'); a.px(12,9,'n'); a.px(7,5,'N'); });
  ICONS['duchess-umbrella'] = paint16(function (a) { a.blob(8,5,5,2.6,'P'); a.rect(3,5,11,2,'P'); a.rect(8,7,1,6,'k'); a.px(7,13,'k'); a.px(6,9,'b'); a.px(10,10,'b'); a.px(8,11,'b'); a.px(5,12,'b'); });
  ICONS['boo-bat'] = paint16(function (a) { a.blob(8,8,2.4,3,'P'); a.line(2,5,6,8,'P'); a.line(14,5,10,8,'P'); a.rect(2,5,4,2,'P'); a.rect(10,5,4,2,'P'); a.px(7,7,'Y'); a.px(9,7,'Y'); a.px(8,10,'w'); });
  ICONS['lantern-eel'] = paint16(function (a) { a.line(2,13,6,9,'d'); a.line(6,9,10,11,'d'); a.line(10,11,13,7,'d'); a.blob(13,6,1.6,1.4,'u'); a.px(14,5,'k'); a.line(12,5,11,2,'g'); a.px(11,1,'Y'); a.px(10,1,'e'); });
  ICONS['seahorse-sentry'] = paint16(function (a) { a.blob(8,5,2.4,2,'O'); a.rect(10,5,3,1,'O'); a.blob(8,9,2,3,'O'); a.line(8,12,6,14,'O'); a.px(5,13,'O'); a.rect(6,2,5,2,'B'); a.px(9,1,'y'); a.px(8,4,'k'); });
  ICONS['target-sprite'] = paint16(function (a) { a.blob(8,8,6,6,'w'); a.blob(8,8,4.4,4.4,'r'); a.blob(8,8,3,3,'w'); a.blob(8,8,1.6,1.6,'H'); a.px(7,7,'k'); a.px(9,7,'k'); });
  ICONS['lake-noodle'] = paint16(function (a) { a.rect(0,11,16,5,'b'); a.rect(0,11,16,1,'c'); a.line(6,11,7,4,'t'); a.line(7,11,8,4,'t'); a.blob(9,3,2.4,1.6,'t'); a.px(10,2,'k'); a.px(12,4,'q'); });
  ICONS['dock-frog'] = paint16(function (a) { a.rect(0,12,16,3,'n'); a.rect(0,12,16,1,'E'); a.blob(8,9,4,2.6,'H'); a.blob(6,6,1.4,1.4,'H'); a.blob(10,6,1.4,1.4,'H'); a.px(6,6,'k'); a.px(10,6,'k'); a.rect(7,10,3,1,'T'); });
  ICONS['cay-hat-seeks-head'] = paint16(function (a) { a.rect(3,8,10,2,'P'); a.blob(8,6,4,2.4,'P'); a.px(3,7,'P'); a.px(12,7,'P'); a.px(8,5,'y'); a.px(4,12,'m'); a.px(7,13,'m'); a.px(11,12,'m'); });
  ICONS['cay-roarick-hides'] = paint16(function (a) { a.blob(5,6,3,3,'O'); a.blob(5,6,2,2,'y'); a.px(4,6,'k'); a.rect(6,7,10,8,'n'); a.rect(6,9,10,1,'N'); a.rect(6,12,10,1,'N'); a.px(2,3,'w'); });
  ICONS['hulk-boo-mirror'] = paint16(function (a) { a.rect(3,1,10,14,'y'); a.rect(4,2,8,12,'c'); a.blob(8,8,3,4,'m'); a.px(7,7,'k'); a.px(9,7,'k'); a.blob(8,10,1,1,'k'); });
  ICONS['hulk-snoring-chest'] = paint16(function (a) { a.rect(2,8,12,7,'n'); a.rect(2,6,12,3,'N'); a.rect(2,10,12,1,'y'); a.rect(7,9,2,3,'y'); a.px(12,3,'w'); a.px(14,1,'w'); a.px(10,4,'w'); });
  ICONS['rival-duck-figurehead'] = paint16(function (a) { a.blob(8,9,4,3,'y'); a.blob(10,5,2.4,2.2,'y'); a.rect(12,5,3,1,'O'); a.px(10,4,'k'); a.rect(9,1,3,2,'y'); a.px(9,0,'Y'); a.px(11,0,'Y'); a.px(4,13,'c'); a.px(6,14,'c'); });
  ICONS['rival-sock-cannonball'] = paint16(function (a) { a.blob(8,9,5,5,'w'); a.line(4,7,12,7,'r'); a.line(3,10,13,10,'b'); a.line(5,13,11,13,'r'); a.rect(11,3,2,4,'w'); a.rect(11,3,2,1,'r'); });
  ICONS['rival-scoreboard'] = paint16(function (a) { a.rect(1,2,14,10,'n'); a.rect(2,3,12,8,'k'); a.rect(3,4,4,1,'w'); a.rect(3,7,4,1,'w'); a.px(9,4,'w'); a.px(9,7,'w'); a.line(8,5,12,9,'w'); a.rect(4,12,1,3,'n'); a.rect(11,12,1,3,'n'); });
  ICONS['duchess-tea-bucket'] = paint16(function (a) { a.rect(3,7,10,8,'g'); a.rect(3,7,10,1,'G'); a.rect(4,8,8,2,'c'); a.blob(7,6,2,1.6,'w'); a.rect(9,4,2,3,'w'); a.px(11,5,'w'); a.line(3,7,8,2,'G'); a.line(8,2,13,7,'G'); });
  ICONS['dive-octopus-helmet'] = paint16(function (a) { a.blob(8,7,5,5,'y'); a.blob(8,7,3,3,'c'); a.px(7,7,'Q'); a.px(9,7,'Q'); a.px(8,7,'k'); a.line(4,11,2,15,'Q'); a.line(12,11,14,15,'Q'); a.rect(5,12,6,2,'o'); });
  // v29 icons
  ICONS['pell-lunch'] = paint16(function (a) { a.rect(2, 6, 12, 8, 'a'); a.rect(2, 6, 12, 2, 'g'); a.rect(2, 3, 12, 3, 'A'); a.rect(7, 2, 2, 1, 'k'); a.px(8, 10, 'O'); a.rect(10, 8, 1, 3, 'k'); a.rect(11, 8, 2, 1, 'r'); });
  ICONS['pim-jar-of-air'] = paint16(function (a) { a.rect(4, 4, 8, 10, 'k'); a.rect(5, 5, 6, 8, 'c'); a.rect(5, 2, 6, 2, 'n'); a.px(6, 7, 'w'); a.px(9, 10, 'w'); a.rect(1, 12, 5, 3, 'e'); a.rect(2, 13, 3, 1, 'R'); });
  ICONS['sorry-lot-biscuit'] = paint16(function (a) { a.blob(8, 9, 5, 4.5, 'o'); a.px(6, 7, 'N'); a.px(10, 8, 'N'); a.px(8, 11, 'N'); a.rect(10, 1, 5, 6, 'w'); a.rect(11, 3, 3, 1, 'R'); a.rect(11, 5, 2, 1, 'k'); });
  ICONS['fernfox-fold'] = paint16(function (a) { a.line(2, 14, 6, 6, 't'); a.line(4, 14, 4, 4, 'T'); a.blob(10, 10, 4, 3, 'O'); a.blob(9, 6, 2.6, 2.4, 'O'); a.px(8, 3, 'O'); a.px(10, 3, 'O'); a.px(8, 6, 'k'); a.px(13, 12, 'w'); });
  ICONS['mossback-scarecrow'] = paint16(function (a) { a.blob(8, 11, 6, 3.4, 'T'); a.rect(3, 9, 10, 2, 't'); a.rect(8, 2, 1, 8, 'n'); a.rect(6, 4, 5, 1, 'n'); a.px(8, 2, 'y'); a.px(5, 9, 'y'); a.px(11, 9, 'r'); a.px(14, 11, 'g'); });
  ICONS['fort-ledger-names'] = paint16(function (a) { a.rect(1, 3, 14, 11, 'k'); a.rect(2, 4, 6, 9, 'e'); a.rect(8, 4, 6, 9, 'w'); a.rect(3, 6, 4, 1, 'n'); a.rect(3, 8, 3, 1, 'n'); a.rect(9, 6, 4, 1, 'n'); a.rect(9, 8, 4, 1, 'r'); a.rect(9, 10, 3, 1, 'n'); });
  ICONS['mossback-tortoise'] = paint16(function (a) { a.blob(7, 10, 5.5, 3.4, 'T'); a.rect(3, 8, 8, 1, 't'); a.px(5, 7, 'y'); a.px(9, 7, 'r'); a.rect(12, 9, 3, 2, 'g'); a.px(14, 9, 'k'); a.px(3, 13, 'g'); a.px(10, 13, 'g'); });
  ICONS['fern-fox'] = paint16(function (a) { a.blob(8, 10, 5, 3.6, 'O'); a.blob(5, 6, 3, 2.8, 'O'); a.px(3, 3, 'O'); a.px(6, 3, 'O'); a.px(4, 6, 'k'); a.px(13, 9, 'w'); a.px(14, 8, 'w'); a.px(5, 8, 'w'); });
  ICONS['signpost-sparrow'] = paint16(function (a) { a.rect(7, 4, 2, 11, 'n'); a.rect(2, 5, 10, 3, 's'); a.px(12, 6, 's'); a.blob(9, 3, 2.6, 2, 'o'); a.px(11, 2, 'k'); a.px(12, 3, 'y'); });
  // v31
  ICONS['cactus-hat'] = paint16(function (a) { a.rect(6, 5, 4, 10, 't'); a.rect(2, 8, 2, 4, 't'); a.rect(2, 11, 4, 2, 't'); a.rect(12, 7, 2, 4, 't'); a.rect(10, 10, 4, 2, 't'); a.rect(3, 3, 11, 1, 'y'); a.rect(5, 1, 6, 2, 'y'); a.px(12, 1, 'y'); a.px(13, 0, 'y'); a.px(9, 7, 'q'); });
  ICONS['resting-stake'] = paint16(function (a) { a.rect(1, 11, 14, 2, 'n'); a.rect(1, 11, 3, 2, 'r'); a.rect(1, 13, 14, 1, 'N'); a.rect(11, 3, 2, 8, 'n'); a.rect(11, 3, 2, 2, 'r'); a.px(9, 2, 'k'); a.px(14, 2, 'k'); });
  ICONS['drifters-strike'] = paint16(function (a) { a.rect(7, 7, 2, 7, 'n'); a.rect(1, 1, 14, 7, 'k'); a.rect(2, 2, 12, 5, 'w'); a.rect(3, 3, 4, 1, 'r'); a.rect(8, 3, 5, 1, 'r'); a.rect(3, 5, 7, 1, 'r'); a.blob(8, 14, 5, 1.4, 'n'); });
  ICONS['sandwhale-breach'] = paint16(function (a) { a.blob(8, 8, 6, 3.4, 'a'); a.rect(3, 9, 10, 1, 'c'); a.px(12, 7, 'k'); a.rect(1, 6, 2, 2, 'a'); a.rect(0, 13, 16, 3, 'E'); a.px(2, 11, 'E'); a.px(13, 11, 'E'); a.px(5, 12, 'e'); });
  ICONS['mirage-water'] = paint16(function (a) { a.blob(8, 8, 7, 7, 'c', false); a.blob(8, 8, 5.6, 5.6, 'w', false); a.rect(5, 4, 6, 9, 'c'); a.rect(6, 8, 4, 4, 'b'); a.rect(5, 4, 1, 9, 'w'); a.rect(4, 13, 8, 1, 'a'); });
  ICONS['dustspur-weather-names'] = paint16(function (a) { a.blob(8, 7, 6, 6, 'o'); a.blob(8, 7, 4.8, 4.8, 'e', false); a.rect(8, 3, 1, 4, 'k'); a.rect(8, 6, 3, 1, 'r'); a.rect(3, 14, 10, 1, 'k'); });
  ICONS['echo-politeness'] = paint16(function (a) { a.rect(0, 12, 16, 4, 'L'); a.rect(0, 0, 2, 16, 'l'); a.rect(14, 0, 2, 16, 'l'); a.blob(6, 9, 2, 2, 'O'); a.px(6, 6, 'k'); a.line(8, 6, 11, 2, 'w'); a.line(9, 7, 13, 4, 'g'); a.line(10, 8, 13, 7, 'G'); });
  ICONS['goat-cloud'] = paint16(function (a) { a.blob(10, 4, 4, 2.4, 'w'); a.px(9, 7, 'c'); a.px(12, 8, 'c'); a.blob(6, 11, 4, 2.4, 'w'); a.blob(9, 8, 1.8, 1.8, 'w'); a.line(9, 6, 7, 4, 'S'); a.rect(3, 13, 1, 3, 'k'); a.rect(8, 13, 1, 3, 'k'); });
  ICONS['rope-bridge-middle'] = paint16(function (a) { a.line(0, 6, 8, 10, 's'); a.line(8, 10, 15, 6, 's'); for (var x = 0; x < 16; x += 2) a.rect(x, 10 + (x > 4 && x < 12 ? 1 : 0) - (x < 2 || x > 13 ? 2 : 0), 1, 2, 'n'); a.rect(0, 13, 16, 3, 'l'); a.px(6, 3, 'y'); a.px(8, 2, 'y'); a.px(10, 3, 'y'); });
  ICONS['sabra-opinions'] = paint16(function (a) { a.blob(8, 11, 5, 3, 'y'); a.rect(3, 8, 10, 3, 'y'); a.rect(13, 9, 2, 2, 'y'); a.rect(4, 8, 8, 1, 'Y'); a.px(6, 5, 'w'); a.px(8, 3, 'w'); a.px(10, 5, 'w'); });
  ICONS['welcome-banner'] = paint16(function (a) { a.rect(0, 4, 3, 12, 'S'); a.rect(13, 4, 3, 12, 'S'); a.rect(0, 2, 16, 3, 's'); a.rect(3, 6, 10, 4, 'B'); a.px(4, 7, 'y'); a.px(6, 7, 'y'); a.px(8, 7, 'y'); a.line(9, 8, 11, 12, 'y'); a.px(11, 13, 'g'); });
  ICONS['velmarrow-rain-jar'] = paint16(function (a) { a.rect(4, 4, 8, 11, 'k'); a.rect(5, 5, 6, 9, 'c'); a.rect(4, 2, 8, 2, 'n'); a.px(6, 7, 'b'); a.px(9, 9, 'b'); a.px(7, 11, 'b'); a.blob(8, 7, 2, 1, 'g', false); a.px(8, 3, 'y'); });
  ICONS['sand-whale'] = paint16(function (a) { a.rect(0, 11, 16, 5, 'E'); a.line(6, 11, 9, 4, 'a'); a.line(7, 11, 10, 5, 'a'); a.line(8, 11, 10, 6, 'A'); a.rect(2, 10, 12, 1, 'e'); });
  ICONS['mirage-moth'] = paint16(function (a) { a.blob(4, 8, 3.4, 4, 'E'); a.blob(12, 8, 3.4, 4, 'E'); a.px(4, 8, 'q'); a.px(12, 8, 'c'); a.rect(7, 5, 2, 7, 'n'); a.px(6, 3, 'k'); a.px(9, 3, 'k'); });
  ICONS['tumble-hog'] = paint16(function (a) { a.blob(8, 9, 6, 5, 'N'); for (var i = 0; i < 10; i++) a.px(3 + i, 4 + (i % 2), 'n'); a.blob(11, 10, 2.6, 2, 'E', false); a.px(12, 9, 'k'); a.px(11, 11, 'q'); });
  ICONS['stormhorn-goat'] = paint16(function (a) { a.blob(7, 10, 5, 3, 'w'); a.blob(12, 6, 2.4, 2.4, 'w'); a.line(11, 4, 9, 1, 'S'); a.line(13, 4, 12, 1, 'S'); a.px(12, 6, 'k'); a.rect(4, 12, 1, 3, 'k'); a.rect(9, 12, 1, 3, 'k'); });
  ICONS['kite-lizard'] = paint16(function (a) { a.rect(2, 8, 11, 2, 'T'); a.rect(12, 7, 3, 3, 't'); a.px(13, 7, 'k'); for (var i = 0; i < 7; i++) { a.rect(4 + i, 3 + Math.abs(i - 3), 1, 5 - Math.abs(i - 3), i % 2 ? 'O' : 'i'); a.rect(4 + i, 10, 1, 4 - Math.abs(i - 3) * 0.7, i % 2 ? 'O' : 'i'); } });
  ICONS['thunder-snail'] = paint16(function (a) { a.rect(2, 12, 12, 2, 's'); a.rect(12, 9, 2, 4, 's'); a.px(12, 7, 'k'); a.px(14, 7, 'k'); a.blob(7, 9, 4, 4, 'G'); a.blob(7, 9, 2, 2, 'g'); a.px(7, 9, 'y'); a.px(8, 8, 'y'); });
  // v31.1 beasts
  ICONS['gorse-hare'] = paint16(function (a) { a.blob(7, 11, 5, 3, 'N'); a.blob(12, 9, 2.6, 2.2, 'n'); a.px(13, 8, 'k'); a.line(11, 7, 10, 2, 't'); a.line(12, 7, 13, 2, 'T'); a.px(10, 1, 'y'); a.px(2, 10, 'w'); });
  ICONS['pebble-newt'] = paint16(function (a) { a.blob(8, 12, 7, 2.4, 'S'); a.rect(3, 8, 9, 2, 'o'); a.rect(11, 7, 3, 3, 'o'); a.line(3, 9, 0, 11, 'o'); a.px(5, 8, 'B'); a.px(8, 8, 'B'); a.px(12, 7, 'k'); });
  ICONS['stake-owl'] = paint16(function (a) { a.rect(12, 1, 2, 13, 'n'); a.rect(12, 1, 2, 2, 'r'); a.blob(6, 10, 4, 4, 'N'); a.blob(4, 8, 1.4, 1.4, 'w'); a.blob(8, 8, 1.4, 1.4, 'w'); a.px(4, 8, 'y'); a.px(8, 8, 'y'); a.blob(6, 14, 5, 1.2, 'k'); });
  ICONS['jackalope'] = paint16(function (a) { a.blob(7, 11, 5, 3, 'E'); a.blob(12, 9, 2.6, 2.2, 'E'); a.px(13, 8, 'k'); a.rect(11, 3, 1, 4, 'E'); a.line(10, 6, 8, 2, 'w'); a.line(14, 6, 15, 2, 'w'); a.px(7, 3, 'w'); a.px(15, 4, 'w'); });
  ICONS['ledge-wyrmling'] = paint16(function (a) { a.blob(8, 11, 5, 3, 'O'); a.blob(13, 10, 2.4, 2, 'O'); a.rect(12, 7, 1, 2, 'r'); a.px(14, 9, 'y'); a.rect(5, 7, 5, 3, 'i'); a.line(1, 13, 4, 12, 'O'); a.px(15, 6, 'a'); });
  ICONS['dust-bunny'] = paint16(function (a) { a.blob(8, 10, 5, 4, 'E'); a.rect(6, 2, 2, 6, 'E'); a.rect(9, 3, 2, 5, 'e'); a.px(10, 9, 'k'); a.px(2, 6, 'e'); a.px(14, 12, 'e'); a.px(13, 5, 'e'); });
  // v48
  ICONS['gold-feather'] = paint16(function (a) { a.line(2, 14, 13, 3, 'w'); a.line(3, 11, 11, 3, 'y'); a.line(4, 12, 13, 4, 'Y'); a.line(4, 9, 9, 3, 'y'); a.line(6, 12, 13, 6, 'o'); a.px(1, 15, 'w'); });
  ICONS['boat-named'] = paint16(function (a) { a.rect(8, 1, 1, 10, 'E'); a.rect(9, 2, 2, 8, 'w'); a.rect(11, 5, 2, 5, 'o'); a.rect(5, 4, 3, 6, 'o'); a.rect(2, 11, 12, 1, 'r'); a.rect(3, 12, 10, 2, 'E'); a.rect(0, 14, 16, 2, 'b'); });
  ICONS['spare-crown'] = paint16(function (a) { a.rect(3, 7, 10, 5, 'y'); a.rect(3, 4, 2, 3, 'y'); a.rect(7, 3, 2, 4, 'y'); a.rect(11, 4, 2, 3, 'y'); a.px(8, 9, 'r'); a.px(5, 9, 'b'); a.px(10, 9, 'b'); a.rect(3, 12, 10, 1, 'o'); });
  ICONS['teaspoon-nest'] = paint16(function (a) { a.blob(8, 12, 7, 3, 'E'); a.line(4, 10, 6, 4, 'S'); a.blob(6, 3, 1, 2, 'w'); a.line(8, 10, 8, 4, 'S'); a.blob(8, 2, 1, 2, 'w'); a.line(12, 10, 10, 4, 'S'); a.blob(11, 3, 1, 2, 'w'); a.line(1, 12, 14, 12, 'c'); });
  ICONS['round-door'] = paint16(function (a) { a.blob(8, 8, 7, 7, 'k'); a.blob(8, 8, 5, 5, 'o'); a.blob(8, 10, 3, 2, 'y'); a.px(8, 2, 'y'); a.px(2, 7, 'y'); a.px(14, 7, 'y'); a.px(4, 13, 'y'); a.px(12, 13, 'y'); });
  ICONS['dragon-pillow'] = paint16(function (a) { a.blob(8, 10, 7, 4, 'k'); a.blob(8, 10, 5, 2, 'E'); a.blob(8, 10, 2, 1, 'o'); a.px(5, 3, 'o'); a.px(6, 2, 'y'); a.px(10, 4, 'o'); a.px(11, 3, 'y'); });
  ICONS['shell-teacups'] = paint16(function (a) { a.blob(8, 10, 5, 4, 'w'); a.rect(3, 6, 2, 3, 'w'); a.rect(7, 5, 2, 3, 'w'); a.rect(11, 6, 2, 3, 'w'); a.rect(6, 9, 5, 1, 'r'); a.rect(8, 9, 1, 4, 'r'); a.rect(4, 14, 9, 1, 'E'); });
  ICONS['highest-nest'] = paint16(function (a) { a.rect(0, 9, 16, 3, 'b'); a.blob(5, 7, 2, 4, 't'); a.blob(10, 5, 3, 5, 't'); a.px(10, 1, 'w'); a.blob(8, 14, 7, 2, 'E'); a.line(2, 13, 13, 13, 'c'); a.blob(2, 3, 1, 1, 'y'); });
  ICONS['button-crab'] = paint16(function (a) { a.blob(8, 11, 5, 3, 'r'); a.blob(2, 8, 2, 2, 'r'); a.blob(13, 8, 2, 2, 'r'); a.blob(8, 5, 4, 2, 'y'); a.px(7, 5, 'o'); a.px(9, 5, 'o'); a.px(6, 9, 'k'); a.px(10, 9, 'k'); });
  ICONS['nest-wren'] = paint16(function (a) { a.blob(7, 7, 3, 3, 'E'); a.blob(7, 8, 2, 2, 'c'); a.blob(11, 5, 2, 2, 'E'); a.px(11, 4, 'k'); a.px(14, 5, 'o'); a.rect(3, 3, 1, 4, 'E'); a.blob(8, 13, 7, 2, 'c'); });
  ICONS['ember-newt'] = paint16(function (a) { a.blob(8, 9, 5, 2, 'R'); a.blob(12, 8, 2, 2, 'R'); a.line(1, 12, 4, 10, 'R'); a.px(6, 8, 'y'); a.px(8, 9, 'o'); a.px(10, 8, 'y'); a.px(12, 7, 'k'); a.px(5, 12, 'R'); a.px(10, 12, 'R'); a.px(8, 3, 'w'); a.px(9, 4, 'w'); });
  // v49
  ICONS['bridge-mender'] = paint16(function (a) { a.rect(1, 3, 2, 10, 'E'); a.rect(13, 3, 2, 10, 'E'); a.line(2, 5, 8, 8, 'r'); a.line(8, 8, 13, 5, 'r'); [3, 5, 7, 9, 11].forEach(function (x, i) { a.rect(x, 11 + (i > 0 && i < 4 ? 1 : 0), 1, 2, i === 2 ? 'y' : 'c'); }); a.rect(0, 15, 16, 1, 'b'); });
  ICONS['kite-maker'] = paint16(function (a) { a.line(9, 1, 4, 6, 'r'); a.line(9, 1, 14, 6, 'y'); a.rect(5, 4, 4, 3, 'r'); a.rect(9, 3, 4, 4, 'y'); a.rect(6, 7, 3, 2, 'y'); a.rect(9, 7, 3, 2, 'r'); a.rect(8, 9, 2, 2, 'o'); a.line(8, 11, 4, 15, 'w'); a.px(6, 13, 'b'); });
  ICONS['sock-tail'] = paint16(function (a) { a.line(2, 1, 13, 4, 'w'); a.rect(3, 3, 3, 6, 'r'); a.rect(3, 8, 5, 2, 'r'); a.rect(3, 3, 3, 1, 'w'); a.rect(10, 5, 3, 6, 'b'); a.rect(10, 10, 5, 2, 'b'); a.rect(10, 5, 3, 1, 'w'); a.rect(10, 7, 3, 1, 'y'); a.rect(3, 6, 3, 1, 'y'); });
  ICONS['yak-sneeze'] = paint16(function (a) { a.blob(6, 9, 6, 5, 'w'); a.blob(4, 6, 3, 3, 'w'); a.line(8, 4, 6, 1, 'E'); a.blob(11, 10, 2, 2, 'R'); a.px(8, 7, 'k'); a.px(9, 7, 'k'); a.line(14, 8, 15, 6, 'b'); a.line(14, 10, 15, 10, 'b'); a.line(14, 12, 15, 14, 'b'); });
  ICONS['three-stories'] = paint16(function (a) { a.rect(1, 2, 8, 5, 'c'); a.px(3, 7, 'c'); a.rect(7, 6, 8, 5, 'y'); a.px(12, 11, 'y'); a.rect(1, 9, 5, 4, 'w'); a.px(3, 13, 'w'); a.rect(2, 4, 5, 1, 'E'); a.rect(9, 8, 4, 1, 'E'); a.rect(2, 11, 3, 1, 'E'); });
  ICONS['ginkgo-tail'] = paint16(function (a) { a.blob(8, 11, 6, 3, 'c'); a.rect(2, 8, 13, 2, 'E'); a.blob(8, 5, 4, 3, 'o'); a.px(5, 2, 'w'); a.px(11, 2, 'w'); a.px(6, 5, 'k'); a.px(10, 5, 'k'); a.rect(7, 6, 3, 1, 'w'); a.line(3, 11, 13, 11, 'E'); });
  ICONS['not-a-kite'] = paint16(function (a) { a.blob(4, 6, 3, 4, 'c'); a.blob(12, 6, 3, 4, 'c'); a.rect(1, 6, 6, 1, 'o'); a.rect(10, 6, 6, 1, 'o'); a.rect(7, 3, 2, 8, 'E'); a.px(6, 1, 'E'); a.px(9, 1, 'E'); a.line(8, 11, 6, 15, 'r'); });
  ICONS['old-perch'] = paint16(function (a) { a.blob(9, 11, 6, 4, 'S'); a.blob(9, 9, 5, 2, 'w'); a.blob(7, 9, 2, 1, 'S'); a.line(1, 5, 5, 5, 'y'); a.line(1, 5, 2, 4, 'y'); a.line(1, 5, 2, 6, 'y'); });
  ICONS['guest-washing'] = paint16(function (a) { a.rect(0, 14, 16, 2, 'G'); a.rect(2, 4, 1, 10, 'E'); a.rect(13, 4, 1, 10, 'E'); a.rect(1, 2, 3, 2, 'y'); a.rect(12, 2, 3, 2, 'y'); a.line(3, 5, 12, 5, 'w'); a.rect(7, 5, 2, 3, 'r'); });
  ICONS['guest-sky'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'b'); a.blob(4, 4, 3, 1, 'w'); a.blob(12, 6, 2, 1, 'w'); a.blob(8, 14, 5, 4, 'E'); a.px(7, 10, 'y'); a.px(9, 10, 'y'); a.rect(8, 11, 1, 1, 'r'); });
  ICONS['guest-paving'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'E'); [0, 1, 2].forEach(function (r) { [0, 1, 2].forEach(function (c) { a.rect(1 + c * 5, 1 + r * 5, 4, 4, (r + c) % 2 ? 'c' : 'w'); }); }); a.blob(8, 8, 1, 1, 'y'); });
  ICONS['guest-sentence'] = paint16(function (a) { a.rect(6, 8, 4, 7, 'c'); a.blob(8, 6, 6, 3, 'r'); a.px(5, 5, 'w'); a.px(8, 4, 'w'); a.px(11, 6, 'w'); a.px(12, 12, 'E'); a.px(14, 12, 'E'); a.px(2, 12, 'E'); });
  ICONS['guest-umbrella'] = paint16(function (a) { a.blob(8, 6, 6, 4, 'P'); a.rect(1, 8, 14, 3, 'b'); a.rect(0, 9, 16, 7, 'b'); a.rect(8, 7, 1, 7, 'E'); a.rect(6, 13, 2, 1, 'E'); a.px(8, 1, 'y'); });
  ICONS['guest-cloud'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'b'); a.blob(8, 4, 6, 2, 'w'); a.blob(5, 3, 3, 2, 'w'); a.blob(8, 12, 4, 4, 'w'); a.px(6, 11, 'y'); a.px(10, 11, 'y'); a.rect(5, 14, 7, 1, 'r'); });
  ICONS['home-kite'] = paint16(function (a) { a.rect(9, 1, 3, 3, 'r'); a.rect(12, 1, 2, 3, 'y'); a.rect(10, 4, 3, 2, 'y'); a.line(10, 6, 4, 11, 'w'); a.rect(3, 9, 2, 5, 'E'); a.rect(0, 13, 10, 1, 'c'); a.rect(0, 14, 16, 2, 'b'); });
  ICONS['cloud-yak'] = paint16(function (a) { a.blob(7, 8, 6, 5, 'w'); a.blob(4, 6, 3, 3, 'w'); a.blob(12, 10, 2, 2, 'R'); a.line(10, 5, 8, 2, 'E'); a.line(13, 6, 15, 3, 'E'); a.px(10, 8, 'k'); a.px(13, 8, 'k'); a.rect(3, 13, 2, 1, 'E'); a.rect(9, 13, 2, 1, 'E'); });
  ICONS['paper-moth'] = ICONS['not-a-kite'];
  ICONS['step-hare'] = paint16(function (a) { a.blob(6, 10, 4, 3, 'c'); a.blob(11, 7, 2, 2, 'c'); a.line(10, 5, 8, 1, 'c'); a.line(12, 5, 12, 1, 'c'); a.px(12, 7, 'k'); a.blob(2, 9, 1, 1, 'w'); a.rect(8, 9, 4, 1, 'b'); a.rect(3, 13, 4, 1, 'E'); a.rect(9, 13, 2, 1, 'E'); });
  // v50
  ICONS['great-kite'] = paint16(function (a) { [0, 1, 2, 3, 4, 5].forEach(function (i) { a.rect(8 - i, i, i, 1, 'r'); a.rect(8, i, i + 1, 1, 'y'); }); [0, 1, 2, 3, 4].forEach(function (i) { a.rect(3 + i, 6 + i, 5 - i, 1, 'y'); a.rect(8, 6 + i, 5 - i, 1, 'r'); }); a.px(6, 4, 'k'); a.px(10, 4, 'k'); a.line(8, 11, 8, 13, 'w'); a.rect(6, 13, 5, 1, 'E'); a.blob(8, 12, 1, 1, 'c'); });
  ICONS['first-flight'] = paint16(function (a) { a.blob(4, 13, 4, 2, 'w'); a.blob(11, 14, 5, 2, 'w'); a.blob(8, 12, 3, 2, 'w'); a.line(8, 10, 8, 2, 'y'); a.line(8, 2, 5, 5, 'y'); a.line(8, 2, 11, 5, 'y'); a.px(2, 4, 'w'); a.px(13, 7, 'w'); });
  ICONS['very-big-door'] = paint16(function (a) { a.rect(3, 4, 10, 12, 'S'); a.blob(8, 4, 5, 3, 'S'); a.rect(4, 5, 8, 11, 'E'); a.blob(8, 5, 3, 2, 'E'); a.rect(8, 3, 1, 13, 'k'); a.px(6, 9, 'y'); a.rect(10, 12, 2, 4, 'r'); });
  ICONS['mizzle-tales'] = paint16(function (a) { a.blob(8, 9, 5, 5, 'w'); a.blob(6, 8, 1, 1, 'y'); a.blob(10, 8, 1, 1, 'y'); a.px(6, 8, 'k'); a.px(10, 8, 'k'); a.px(8, 10, 'o'); a.rect(4, 3, 9, 2, 'b'); a.rect(4, 12, 9, 2, 'r'); a.rect(11, 12, 2, 4, 'r'); a.px(6, 12, 'c'); a.px(9, 12, 'c'); });
  ICONS['rain-at-home'] = paint16(function (a) { a.blob(8, 4, 6, 3, 'S'); a.blob(5, 3, 3, 2, 'w'); a.line(4, 8, 3, 10, 'b'); a.line(8, 8, 7, 10, 'b'); a.line(12, 8, 11, 10, 'b'); a.rect(6, 12, 5, 3, 'c'); a.line(5, 12, 8, 10, 'r'); a.line(8, 10, 11, 12, 'r'); a.rect(0, 15, 16, 1, 't'); });
  ICONS['diary-day-one'] = paint16(function (a) { a.rect(3, 2, 10, 12, 'b'); a.rect(4, 2, 1, 12, 'k'); a.rect(6, 4, 6, 4, 'c'); a.blob(9, 6, 2, 1, 'w'); a.rect(6, 10, 5, 1, 'c'); a.rect(12, 3, 1, 11, 'w'); });
  ICONS['cloud-trout'] = paint16(function (a) { a.blob(8, 6, 5, 3, 'w'); a.blob(8, 7, 4, 2, 'S'); a.rect(1, 4, 2, 5, 'S'); a.px(12, 5, 'k'); a.px(6, 5, 'b'); a.px(8, 6, 'b'); a.px(10, 5, 'b'); a.blob(5, 14, 5, 2, 'w'); a.blob(12, 14, 4, 2, 'w'); });
  ICONS['four-perches'] = paint16(function (a) { a.blob(4, 4, 2, 2, 'y'); a.blob(12, 4, 2, 1, 'S'); a.line(11, 6, 10, 7, 'b'); a.line(13, 6, 12, 7, 'b'); a.rect(2, 10, 5, 1, 'w'); a.rect(1, 12, 6, 1, 'w'); a.rect(3, 14, 4, 1, 'w'); a.line(9, 11, 14, 11, 't'); a.px(14, 10, 't'); a.line(9, 13, 13, 13, 't'); });
  ICONS['gold-gap'] = paint16(function (a) { a.line(8, 4, 1, 15, 'S'); a.line(8, 4, 15, 15, 'S'); a.rect(6, 9, 5, 7, 'S'); a.rect(4, 12, 9, 4, 'S'); a.rect(7, 6, 3, 4, 'w'); a.blob(8, 3, 1, 1, 'y'); a.px(8, 0, 'y'); a.px(5, 3, 'y'); a.px(11, 3, 'y'); });
  ICONS['weathercock'] = paint16(function (a) { a.rect(8, 11, 1, 5, 'k'); a.rect(3, 12, 11, 1, 'k'); a.blob(7, 7, 3, 3, 'o'); a.blob(10, 4, 2, 2, 'o'); a.rect(9, 1, 2, 2, 'r'); a.px(13, 4, 'y'); a.px(11, 4, 'k'); a.line(4, 7, 1, 3, 't'); a.line(4, 8, 2, 5, 'b'); });
  ICONS['thunder-mouse'] = paint16(function (a) { a.blob(8, 11, 4, 2, 'S'); a.blob(12, 10, 2, 2, 'S'); a.blob(11, 7, 1, 1, 'R'); a.blob(13, 7, 1, 1, 'R'); a.px(13, 10, 'k'); a.line(4, 10, 2, 8, 'y'); a.line(2, 8, 4, 6, 'y'); a.line(4, 6, 2, 3, 'y'); a.px(8, 3, 'y'); a.px(15, 4, 'y'); });
  // v51
  ICONS['fetched'] = paint16(function (a) { a.blob(7, 9, 4, 3, 'o'); a.blob(12, 6, 2, 2, 'w'); a.px(15, 7, 'y'); a.px(12, 5, 'k'); a.line(6, 8, 1, 2, 'c'); a.line(7, 8, 3, 1, 'b'); a.line(8, 8, 5, 2, 'c'); a.rect(7, 3, 2, 3, 'r'); a.px(7, 2, 'c'); a.blob(4, 14, 4, 1, 'w'); a.blob(12, 14, 3, 1, 'w'); });
  ICONS['under-thane'] = paint16(function (a) { a.blob(9, 6, 5, 4, 'o'); a.blob(5, 4, 2, 2, 'w'); a.px(2, 5, 'y'); a.rect(4, 10, 2, 3, 'o'); a.rect(12, 10, 2, 3, 'o'); a.rect(6, 12, 6, 3, 'y'); a.rect(7, 13, 4, 1, 'E'); });
  ICONS['pie-tile'] = paint16(function (a) { a.blob(8, 9, 7, 4, 'E'); a.blob(8, 8, 7, 4, 'o'); a.blob(8, 7, 5, 3, 'y'); a.rect(6, 5, 5, 4, 'k'); a.rect(7, 6, 3, 2, 'y'); a.line(4, 2, 3, 0, 'w'); a.line(12, 2, 13, 0, 'w'); });
  ICONS['packed-already'] = paint16(function (a) { a.rect(2, 6, 12, 8, 'o'); a.rect(2, 9, 12, 1, 'E'); a.rect(6, 3, 5, 1, 'E'); a.rect(6, 3, 1, 3, 'E'); a.rect(10, 3, 1, 3, 'E'); a.rect(4, 11, 2, 2, 'y'); a.rect(10, 7, 2, 2, 'b'); a.px(8, 9, 'y'); });
  ICONS['safe-safe-safe'] = paint16(function (a) { a.rect(3, 1, 10, 14, 'c'); [3, 6, 9].forEach(function (y) { a.rect(5, y, 4, 1, 'E'); a.line(10, y, 11, y + 1, 't'); a.px(12, y - 1, 't'); }); a.rect(5, 12, 3, 1, 'E'); a.rect(9, 12, 3, 1, 't'); });
  ICONS['the-rota'] = paint16(function (a) { a.rect(0, 2, 16, 12, 'E'); a.rect(1, 3, 14, 10, 't'); [2, 5, 8, 11].forEach(function (x, i) { a.rect(x, 5, 2, 3, 'y'); a.px(x, 6, ['b', 'r', 'w', 'E'][i]); }); a.rect(3, 10, 9, 1, 'w'); });
  ICONS['small-chair'] = paint16(function (a) { a.rect(4, 2, 2, 12, 'E'); a.rect(4, 8, 8, 2, 'r'); a.rect(10, 9, 2, 5, 'E'); a.rect(4, 2, 7, 2, 'o'); a.rect(9, 2, 2, 6, 'o'); a.px(7, 3, 'y'); });
  ICONS['flypast'] = paint16(function (a) { a.blob(8, 11, 4, 4, 'y'); a.rect(0, 13, 16, 3, 'o'); [[8, 3], [4, 5], [12, 5], [1, 8], [14, 8]].forEach(function (p) { a.line(p[0], p[1], p[0] - 2, p[1] - 1, 'E'); a.line(p[0], p[1], p[0] + 2, p[1] - 1, 'E'); }); });
  ICONS['new-griffin'] = paint16(function (a) { a.rect(4, 13, 9, 3, 'S'); a.blob(9, 9, 3, 3, 'R'); a.blob(6, 5, 2, 2, 'w'); a.px(3, 6, 'y'); a.px(5, 5, 'k'); a.rect(10, 7, 3, 4, 'r'); a.px(7, 1, 'y'); a.px(12, 3, 'y'); });
  ICONS['full-nests'] = paint16(function (a) { a.blob(5, 7, 2, 3, 'c'); a.blob(8, 6, 2, 3, 'b'); a.blob(11, 7, 2, 3, 'R'); a.blob(8, 11, 7, 3, 'E'); a.line(2, 10, 13, 10, 'o'); a.px(5, 6, 'y'); a.px(11, 7, 'y'); });
  ICONS['sun-finch'] = paint16(function (a) { a.blob(7, 9, 4, 3, 'y'); a.blob(11, 6, 2, 2, 'y'); a.px(14, 6, 'o'); a.px(11, 5, 'k'); a.rect(1, 8, 3, 1, 'o'); a.rect(6, 13, 1, 2, 'o'); a.rect(9, 13, 1, 2, 'o'); a.px(14, 2, 'w'); });
  ICONS['bean-snail'] = paint16(function (a) { a.rect(3, 0, 2, 16, 'E'); a.blob(9, 8, 3, 3, 't'); a.blob(9, 8, 1, 1, 'c'); a.rect(5, 4, 2, 9, 'c'); a.px(5, 2, 'c'); a.px(7, 2, 'c'); a.blob(2, 5, 1, 1, 't'); a.blob(2, 12, 1, 1, 't'); });
  // v56: Bag-Ending
  ICONS['who-is-asking'] = paint16(function (a) { a.rect(2, 1, 9, 14, 'n'); a.rect(3, 2, 7, 13, 'b'); a.rect(8, 8, 1, 2, 'y'); a.rect(10, 4, 4, 11, 't'); a.rect(11, 4, 3, 1, 'h'); a.rect(12, 9, 3, 6, 't'); a.rect(12, 9, 3, 1, 'h'); });
  ICONS['duck-plates'] = paint16(function (a) { a.blob(6, 9, 4, 2, 'w'); a.blob(11, 5, 2, 2, 'w'); a.rect(13, 5, 2, 1, 'O'); a.px(11, 4, 'k'); a.rect(1, 13, 13, 2, 'A'); a.rect(1, 13, 13, 1, 'a'); });
  ICONS['too-many-teaspoons'] = paint16(function (a) { [2, 6, 10].forEach(function (x, i) { a.blob(x + 1, 3 + i, 1, 1, 'g'); a.rect(x + 1, 6 + i, 1, 6, 'g'); }); a.rect(1, 11, 14, 4, 'r'); a.rect(0, 10, 16, 2, 'y'); });
  ICONS['hello-window'] = paint16(function (a) { a.rect(1, 1, 14, 14, 'w'); a.rect(2, 2, 12, 12, 's'); a.rect(4, 4, 1, 7, 'b'); a.rect(8, 4, 1, 7, 'b'); a.rect(5, 7, 3, 1, 'b'); a.rect(11, 4, 1, 1, 'b'); a.rect(11, 6, 1, 5, 'b'); });
  ICONS['squeaky-tune'] = paint16(function (a) { a.rect(0, 10, 16, 5, 'n'); a.rect(0, 10, 16, 1, 'E'); a.rect(5, 9, 6, 5, 'y'); a.rect(5, 9, 6, 1, 'Y'); a.rect(8, 1, 1, 5, 'k'); a.rect(8, 1, 4, 1, 'k'); a.rect(11, 1, 1, 4, 'k'); a.blob(7, 6, 1, 0.6, 'k'); a.blob(10, 5, 1, 0.6, 'k'); });
  ICONS['somebody-home'] = paint16(function (a) { a.blob(8, 8, 6, 6, 'Y', false); a.rect(5, 4, 6, 8, 'y'); a.rect(6, 5, 4, 6, 'w'); a.rect(7, 7, 2, 3, 'O'); a.rect(4, 12, 8, 2, 'o'); a.rect(5, 2, 6, 2, 'o'); a.rect(7, 1, 2, 1, 'k'); });
  ICONS['bag-ending'] = paint16(function (a) { a.rect(3, 7, 9, 8, 'q'); a.rect(1, 5, 13, 2, 'u'); a.rect(3, 4, 9, 1, 'u'); a.rect(6, 1, 4, 3, 'y'); a.rect(5, 0, 6, 1, 'u'); a.rect(8, 10, 3, 5, 'b'); a.rect(4, 9, 2, 3, 'c'); a.rect(12, 1, 2, 4, 'g'); });
  ICONS['first-sprout'] = paint16(function (a) { a.rect(1, 12, 14, 3, 'N'); a.rect(7, 6, 2, 6, 't'); a.blob(4, 6, 2, 1, 'h'); a.blob(11, 6, 2, 1, 'h'); });
  ICONS['pick-of-the-bunch'] = paint16(function (a) { a.rect(7, 8, 2, 8, 't'); a.blob(8, 5, 5, 4, 'y'); a.blob(8, 5, 2, 2, 'n'); a.blob(4, 12, 2, 1, 'h'); });
  ICONS['for-next-door'] = paint16(function (a) { a.rect(3, 8, 10, 7, 'E'); a.rect(3, 8, 10, 1, 'n'); a.blob(5, 4, 2, 2, 'q'); a.blob(10, 4, 2, 2, 'p'); a.blob(8, 3, 1, 1, 'y'); a.rect(7, 10, 2, 3, 'r'); });
  ICONS['bag-down'] = paint16(function (a) { a.rect(4, 1, 8, 1, 'n'); a.rect(8, 2, 1, 3, 'y'); a.rect(3, 6, 11, 9, 'n'); a.rect(3, 6, 11, 3, 'N'); a.rect(7, 8, 3, 2, 'y'); a.rect(4, 11, 3, 3, 'o'); a.rect(10, 11, 3, 3, 'o'); });
  ICONS['mortimer-shuffles'] = paint16(function (a) { a.rect(1, 6, 9, 1, 'w'); a.rect(1, 14, 9, 1, 'w'); a.rect(1, 6, 1, 9, 'w'); a.rect(9, 6, 1, 9, 'w'); a.rect(3, 9, 1, 4, 'w'); a.rect(7, 9, 1, 4, 'w'); a.px(4, 10, 'w'); a.px(6, 10, 'w'); a.px(5, 11, 'w'); a.rect(12, 2, 4, 9, 't'); a.rect(12, 2, 4, 1, 'h'); a.rect(11, 6, 2, 5, 't'); });
  ICONS['one-creak'] = paint16(function (a) { a.rect(3, 4, 10, 8, 't'); a.rect(4, 3, 8, 1, 'h'); a.rect(1, 8, 3, 6, 't'); a.rect(12, 8, 3, 6, 't'); a.rect(4, 11, 8, 3, 'T'); a.rect(5, 6, 6, 4, 'y'); a.rect(2, 14, 2, 1, 'n'); a.rect(12, 14, 2, 1, 'n'); a.line(1, 1, 3, 3, 'w'); a.line(14, 1, 12, 3, 'w'); });
  ICONS['wallpaper-opinion'] = paint16(function (a) { a.rect(3, 1, 8, 13, 'w'); a.rect(3, 1, 2, 13, 'b'); a.rect(7, 1, 2, 13, 'b'); a.rect(2, 12, 10, 3, 's'); a.blob(13, 10, 1, 4, 'n'); });
  ICONS['down-the-back'] = paint16(function (a) { a.blob(5, 6, 3, 3, 'y'); a.rect(4, 5, 2, 3, 'o'); a.blob(11, 9, 3, 3, 'g'); a.rect(10, 8, 2, 3, 'G'); a.blob(5, 13, 3, 1, 'o'); });
  ICONS['kettle-knows'] = paint16(function (a) { a.blob(7, 10, 5, 4, 'A'); a.rect(5, 5, 4, 1, 'k'); a.rect(12, 7, 3, 2, 'A'); a.line(3, 5, 3, 2, 'k'); a.line(3, 2, 11, 2, 'k'); a.line(11, 2, 11, 5, 'k'); a.px(15, 5, 'w'); a.px(14, 3, 'w'); a.px(15, 1, 'w'); });
  ICONS['knock-knock'] = paint16(function (a) { a.rect(3, 1, 10, 14, 'B'); a.rect(4, 2, 8, 13, 'b'); a.blob(8, 7, 2, 2, 'y'); a.blob(8, 8, 1, 1, 'b'); a.px(1, 5, 'w'); a.px(0, 7, 'w'); a.px(15, 5, 'w'); a.px(15, 8, 'w'); });
  ICONS['favorite-biscuit'] = paint16(function (a) { a.blob(8, 8, 6, 5, 'o'); a.blob(8, 8, 3, 2, 'r'); a.px(7, 7, 'q'); a.px(4, 6, 'E'); a.px(11, 11, 'E'); a.px(12, 6, 'E'); });
  ICONS['very-large-guest'] = paint16(function (a) { a.rect(0, 1, 16, 14, 'w'); a.rect(1, 2, 14, 12, 't'); a.blob(8, 8, 5, 4, 'y'); a.rect(7, 5, 2, 7, 'k'); a.px(6, 6, 'w'); });
  ICONS['round-window'] = paint16(function (a) { a.blob(8, 8, 7, 7, 'w'); a.blob(8, 8, 5, 5, 'P'); a.blob(9, 7, 2, 2, 'Y', false); a.rect(8, 2, 1, 12, 'w'); a.rect(2, 8, 12, 1, 'w'); });
  ICONS['under-the-bed'] = paint16(function (a) { a.rect(0, 2, 16, 5, 'p'); a.rect(0, 2, 16, 1, 'w'); a.rect(1, 7, 14, 8, 'k'); a.blob(5, 10, 1, 1, 'y', false); a.blob(10, 10, 1, 1, 'y', false); a.rect(0, 7, 1, 8, 'n'); a.rect(15, 7, 1, 8, 'n'); });
  ICONS['good-night'] = paint16(function (a) { a.rect(1, 9, 14, 4, 'b'); a.blob(4, 8, 3, 1, 'w'); a.rect(0, 5, 1, 10, 'n'); a.rect(15, 9, 1, 6, 'n'); a.rect(9, 1, 4, 1, 'Y'); a.line(12, 1, 9, 4, 'Y'); a.rect(9, 4, 4, 1, 'Y'); });
  ICONS['lamp-answered'] = paint16(function (a) { a.rect(0, 9, 16, 6, 'B'); a.rect(0, 0, 16, 9, 'P'); a.blob(12, 7, 1, 1, 'y', false); a.rect(12, 10, 1, 4, 'y'); a.px(3, 2, 'w'); a.px(7, 4, 'w'); a.rect(1, 7, 4, 7, 'y'); a.rect(2, 8, 2, 5, 'w'); });
  ICONS['the-owners-postcard'] = paint16(function (a) { a.rect(1, 3, 14, 10, 'w'); a.rect(2, 4, 6, 8, 'c'); a.rect(2, 9, 6, 3, 'b'); a.rect(4, 6, 2, 3, 'r'); a.rect(12, 4, 2, 3, 'r'); a.rect(9, 8, 5, 1, 'S'); a.rect(9, 10, 5, 1, 'S'); });
  ICONS['ten-things'] = paint16(function (a) { a.rect(1, 6, 14, 1, 'n'); a.rect(1, 13, 14, 1, 'n'); a.rect(2, 2, 3, 4, 'c'); a.blob(8, 4, 1, 1, 'y'); a.rect(11, 3, 3, 3, 'r'); a.blob(4, 11, 1, 1, 'q'); a.rect(7, 9, 2, 4, 'g'); a.rect(11, 10, 3, 3, 't'); });
  ICONS['full-shelves'] = paint16(function (a) { [4, 9, 14].forEach(function (y, k) { a.rect(0, y, 16, 1, 'n'); ['r', 'y', 'b', 't', 'q'].forEach(function (c, i) { a.rect(i * 3 + 1, y - 3 + (i + k) % 2, 2, 3 - (i + k) % 2, ['r', 'y', 'b', 't', 'q'][(i + k * 2) % 5]); }); }); });
  ICONS['mortimer'] = ICONS['one-creak'];
  ICONS['teaspoon-jackdaw'] = paint16(function (a) { a.blob(6, 10, 4, 3, 'P'); a.blob(11, 5, 2, 2, 'P'); a.px(12, 4, 'w'); a.rect(13, 5, 2, 1, 'k'); a.rect(14, 5, 1, 6, 'g'); a.blob(14, 12, 1, 1, 'g'); a.rect(5, 14, 1, 2, 'k'); a.rect(8, 14, 1, 2, 'k'); });
  ICONS['plate-duck'] = paint16(function (a) { a.blob(6, 9, 4, 2, 'w'); a.blob(11, 5, 2, 2, 'w'); a.rect(13, 5, 2, 1, 'O'); a.px(11, 4, 'k'); a.rect(1, 13, 13, 1, 'w'); a.rect(3, 14, 9, 1, 'b'); });
  ICONS['pot-snail'] = paint16(function (a) { a.rect(1, 12, 13, 2, 'E'); a.rect(3, 5, 8, 7, 'l'); a.rect(2, 3, 10, 2, 'i'); a.blob(7, 8, 1, 1, 'L'); a.rect(13, 8, 1, 4, 'E'); a.px(15, 7, 'E'); });
  ICONS['doormat-hedgehog'] = paint16(function (a) { a.blob(7, 9, 6, 3, 'N'); [2, 5, 8, 11].forEach(function (x, i) { a.line(x, 8 + i % 2, x - 1, 5 + i % 2, 'n'); a.px(x + 1, 10, 'E'); }); a.blob(13, 10, 1, 1, 'E'); a.px(15, 10, 'k'); a.px(13, 9, 'k'); a.rect(4, 13, 2, 1, 'E'); a.rect(9, 13, 2, 1, 'E'); });
  // v55: Bigmorrow
  ICONS['a-lift-home'] = paint16(function (a) { a.blob(8, 10, 5, 2, 'b'); a.blob(13, 7, 2, 2, 'b'); a.line(7, 8, 2, 3, 'y'); a.line(8, 8, 4, 2, 'y'); a.line(9, 8, 6, 2, 'y'); a.rect(8, 6, 2, 3, 'r'); a.px(14, 6, 'k'); a.line(3, 11, 0, 13, 'b'); });
  ICONS['in-a-teacup'] = paint16(function (a) { a.rect(2, 7, 10, 6, 'w'); a.rect(3, 13, 8, 1, 'w'); a.rect(12, 8, 2, 1, 'w'); a.rect(13, 9, 1, 2, 'w'); a.rect(12, 11, 2, 1, 'w'); a.rect(2, 9, 10, 1, 'b'); a.blob(7, 5, 2, 2, 't'); a.px(6, 5, 'y'); a.px(8, 5, 'y'); a.rect(1, 14, 13, 1, 'S'); });
  ICONS['salt-please'] = paint16(function (a) { a.rect(5, 5, 6, 10, 'w'); a.rect(5, 2, 6, 3, 'S'); a.px(6, 3, 'k'); a.px(8, 3, 'k'); a.px(10, 3, 'k'); a.rect(5, 9, 6, 1, 'b'); });
  ICONS['butter-slide'] = paint16(function (a) { a.rect(4, 6, 9, 7, 'y'); a.rect(2, 9, 2, 4, 'y'); a.rect(1, 13, 14, 1, 'w'); a.line(13, 6, 15, 13, 'o'); a.rect(8, 3, 2, 3, 'r'); a.px(8, 2, 'n'); });
  ICONS['across-the-milk'] = paint16(function (a) { a.rect(1, 12, 14, 3, 'w'); a.rect(4, 9, 8, 3, 'n'); a.rect(8, 2, 1, 7, 'E'); a.rect(9, 3, 4, 2, 'r'); a.rect(9, 5, 3, 1, 'w'); a.rect(9, 6, 2, 1, 'r'); });
  ICONS['dew-upside-down'] = paint16(function (a) { a.blob(8, 8, 6, 6, 'b'); a.blob(5, 5, 2, 1, 'w'); a.rect(7, 6, 3, 4, 'r'); a.rect(7, 10, 3, 2, 'o'); });
  ICONS['rain-on-request'] = paint16(function (a) { a.rect(7, 6, 7, 8, 'b'); a.line(6, 11, 2, 5, 'b'); a.blob(2, 4, 1, 1, 'S'); a.line(1, 8, 0, 11, 'S'); a.line(3, 8, 2, 12, 'S'); a.line(14, 6, 15, 10, 'S'); });
  ICONS['birds-in-him'] = paint16(function (a) { a.blob(8, 13, 7, 3, 'S'); a.rect(4, 6, 1, 5, 'n'); a.blob(4, 4, 2, 2, 't'); a.rect(10, 5, 1, 6, 'n'); a.blob(10, 3, 3, 3, 't'); a.px(11, 2, 'r'); });
  ICONS['bookworm'] = paint16(function (a) { a.blob(8, 5, 4, 4, 't'); a.blob(7, 11, 3, 2, 't'); a.blob(9, 14, 3, 1, 't'); a.rect(5, 4, 3, 3, 'w'); a.rect(9, 4, 3, 3, 'w'); a.px(6, 5, 'k'); a.px(10, 5, 'k'); a.rect(7, 9, 2, 2, 'r'); });
  ICONS['gentle-top'] = paint16(function (a) { a.rect(7, 1, 2, 4, 'n'); a.rect(3, 5, 10, 2, 'r'); a.rect(2, 7, 12, 2, 'y'); a.rect(4, 9, 8, 2, 'b'); a.rect(6, 11, 4, 2, 't'); a.rect(7, 13, 2, 2, 'S'); });
  ICONS['marks-on-the-wall'] = paint16(function (a) { a.rect(4, 1, 1, 14, 'n'); a.rect(4, 12, 5, 1, 'r'); a.rect(4, 9, 5, 1, 'b'); a.rect(4, 6, 5, 1, 'r'); a.rect(4, 2, 8, 1, 'S'); a.rect(11, 11, 3, 3, 't'); });
  ICONS['dear-smudge'] = paint16(function (a) { a.rect(1, 4, 14, 9, 'w'); a.line(1, 4, 8, 9, 'n'); a.line(14, 4, 8, 9, 'n'); a.blob(8, 9, 1, 1, 'r'); });
  ICONS['will-be-back'] = paint16(function (a) { a.rect(2, 1, 2, 14, 'n'); a.rect(12, 1, 2, 14, 'n'); a.rect(4, 3, 8, 2, 'n'); a.rect(4, 7, 8, 2, 'n'); a.rect(3, 11, 10, 3, 'p'); a.px(8, 2, 't'); a.px(7, 3, 't'); a.px(9, 3, 't'); });
  ICONS['back-again'] = paint16(function (a) { a.rect(7, 1, 2, 2, 'E'); a.blob(8, 8, 4, 5, 't'); a.rect(7, 6, 2, 5, 'w'); a.rect(6, 13, 4, 1, 'E'); a.px(8, 15, 'y'); });
  ICONS['a-visit'] = paint16(function (a) { a.blob(6, 11, 5, 4, 't'); a.rect(9, 4, 2, 6, 't'); a.blob(11, 4, 3, 2, 't'); a.px(11, 3, 'k'); a.line(8, 2, 9, 3, 'w'); a.rect(14, 11, 1, 4, 't'); a.blob(14, 10, 1, 1, 'r'); });
  ICONS['the-other-woody'] = paint16(function (a) { a.rect(1, 9, 5, 3, 'n'); a.rect(4, 6, 2, 3, 'n'); a.rect(5, 5, 2, 2, 'n'); a.rect(10, 9, 5, 3, 'o'); a.rect(10, 6, 2, 3, 'o'); a.rect(9, 5, 2, 2, 'o'); a.rect(0, 13, 16, 2, 'r'); });
  ICONS['butter-mouse'] = paint16(function (a) { a.blob(6, 10, 4, 3, 'y'); a.blob(11, 8, 2, 2, 'y'); a.blob(9, 4, 1, 1, 'y'); a.px(12, 7, 'k'); a.px(14, 9, 'r'); a.line(2, 10, 0, 6, 'o'); });
  ICONS['sugar-ant'] = paint16(function (a) { a.rect(4, 1, 6, 6, 'w'); a.rect(9, 1, 1, 6, 'S'); a.blob(4, 10, 2, 2, 'n'); a.blob(8, 10, 1, 1, 'n'); a.blob(12, 9, 2, 2, 'n'); a.px(13, 8, 'w'); a.line(5, 12, 3, 15, 'E'); a.line(8, 12, 8, 15, 'E'); a.line(11, 12, 13, 15, 'E'); });
  ICONS['bumblebus'] = paint16(function (a) { a.blob(7, 9, 6, 4, 'y'); a.rect(4, 6, 2, 7, 'k'); a.rect(8, 5, 2, 8, 'k'); a.blob(13, 8, 2, 2, 'k'); a.px(14, 7, 'w'); a.blob(6, 3, 3, 1, 'w'); a.rect(5, 13, 3, 2, 'r'); });
  ICONS['dew-keeper'] = paint16(function (a) { a.blob(7, 5, 4, 4, 'b'); a.px(5, 3, 'w'); a.blob(7, 12, 5, 2, 't'); a.blob(13, 11, 1, 1, 'k'); a.rect(3, 14, 1, 2, 'k'); a.rect(7, 14, 1, 2, 'k'); a.rect(11, 14, 1, 2, 'k'); });
  // v54: Lanternfall and the High Pools
  function lanI(id, c) { ICONS[id] = paint16(function (a) { a.rect(7, 1, 2, 2, 'E'); a.blob(8, 8, 4, 5, c); a.rect(7, 6, 2, 5, 'w'); a.rect(6, 13, 4, 1, 'E'); a.px(8, 15, 'y'); }); }
  lanI('own-lantern', 'r'); lanI('lantern-tune', 'o'); lanI('lamp-lighter', 'y'); lanI('lantern-bat', 'n');
  ICONS['lantern-bat'] = paint16(function (a) { a.blob(8, 8, 4, 5, 'o'); a.line(4, 5, 1, 10, 'n'); a.line(12, 5, 15, 10, 'n'); a.px(6, 9, 'k'); a.px(10, 9, 'k'); a.rect(6, 13, 1, 2, 'n'); a.rect(9, 13, 1, 2, 'n'); a.rect(7, 1, 2, 2, 'E'); });
  ICONS['combed-grass'] = paint16(function (a) { a.rect(0, 5, 8, 5, 'n'); a.rect(7, 4, 2, 7, 'o'); a.line(9, 6, 15, 9, 'y'); a.line(9, 7, 14, 13, 'y'); a.line(9, 8, 12, 14, 'y'); });
  ICONS['better-hat'] = paint16(function (a) { a.blob(8, 9, 6, 5, 'r'); a.line(5, 5, 5, 13, 'w'); a.line(8, 4, 8, 13, 'w'); a.line(11, 5, 11, 13, 'w'); a.blob(8, 3, 2, 2, 'y'); a.rect(2, 13, 13, 2, 'r'); });
  ICONS['un-pile'] = paint16(function (a) { a.blob(4, 12, 4, 3, 'n'); a.blob(12, 12, 3, 3, 'n'); a.blob(8, 8, 3, 2, 'o'); a.blob(12, 3, 2, 2, 'n'); });
  ICONS['sponge-pop'] = paint16(function (a) { a.rect(3, 2, 11, 8, 'y'); a.px(5, 4, 'n'); a.px(9, 5, 'n'); a.px(12, 3, 'n'); a.px(6, 8, 'n'); a.px(11, 8, 'n'); a.line(4, 12, 4, 15, 'b'); a.line(8, 12, 8, 15, 'b'); a.line(12, 12, 12, 15, 'b'); });
  ICONS['good-long-soak'] = paint16(function (a) { a.blob(8, 12, 7, 3, 'b'); a.blob(8, 8, 3, 3, 'w'); a.rect(5, 4, 7, 2, 'r'); a.px(7, 8, 'k'); a.px(9, 8, 'k'); a.px(3, 5, 'S'); a.px(13, 3, 'S'); a.px(2, 2, 'S'); });
  ICONS['first-flame'] = paint16(function (a) { a.blob(7, 10, 5, 5, 'r'); a.blob(7, 11, 4, 4, 'o'); a.blob(7, 12, 2, 3, 'y'); a.line(7, 5, 9, 1, 'r'); a.line(8, 5, 10, 3, 'o'); a.px(13, 4, 'y'); a.px(2, 5, 'y'); });
  ICONS['giant-duck'] = paint16(function (a) { a.blob(6, 11, 5, 3, 'y'); a.blob(11, 6, 3, 3, 'y'); a.rect(14, 6, 2, 1, 'o'); a.px(12, 5, 'k'); });
  ICONS['hook-a-duck'] = paint16(function (a) { a.blob(6, 12, 5, 3, 'y'); a.blob(10, 8, 2, 2, 'y'); a.px(11, 7, 'k'); a.rect(13, 8, 2, 1, 'o'); a.line(8, 0, 8, 4, 'E'); a.px(9, 5, 'S'); a.px(10, 4, 'S'); });
  ICONS['cool-teens'] = paint16(function (a) { a.blob(9, 6, 4, 3, 'p'); a.rect(12, 7, 3, 2, 'p'); a.line(5, 2, 9, 5, 'r'); a.line(6, 1, 11, 4, 'r'); a.rect(5, 9, 4, 6, 'p'); a.px(11, 6, 'k'); });
  ICONS['toasted-something'] = paint16(function (a) { a.line(3, 15, 9, 7, 'E'); a.blob(10, 5, 3, 4, 'o'); a.px(9, 4, 'y'); a.px(11, 6, 'n'); });
  ICONS['fortune-yesterday'] = paint16(function (a) { a.blob(8, 7, 5, 5, 'b'); a.blob(6, 5, 2, 1, 'w'); a.rect(4, 12, 9, 2, 'y'); a.px(2, 2, 'y'); a.px(14, 3, 'y'); });
  ICONS['right-mask'] = paint16(function (a) { a.blob(8, 9, 5, 5, 'r'); a.line(4, 5, 2, 1, 'w'); a.line(12, 5, 14, 1, 'w'); a.px(6, 8, 'k'); a.px(10, 8, 'k'); a.rect(6, 12, 5, 1, 'k'); });
  ICONS['wind-up-win'] = paint16(function (a) { a.blob(8, 10, 5, 3, 't'); a.blob(12, 6, 2, 2, 't'); a.px(13, 5, 'k'); a.rect(1, 9, 3, 1, 'S'); a.rect(0, 7, 1, 5, 'S'); a.rect(6, 13, 2, 2, 'y'); a.rect(10, 13, 2, 2, 'y'); });
  ICONS['towel-heron'] = paint16(function (a) { a.line(10, 2, 10, 8, 'w'); a.blob(10, 2, 1, 1, 'w'); a.rect(12, 2, 3, 1, 'o'); a.blob(7, 9, 4, 2, 'S'); a.rect(5, 7, 3, 5, 'r'); a.line(7, 12, 7, 15, 'o'); a.px(10, 1, 'k'); });
  ICONS['soap-otter'] = paint16(function (a) { a.blob(7, 11, 5, 3, 'n'); a.blob(13, 9, 2, 2, 'n'); a.px(13, 8, 'k'); a.blob(5, 7, 2, 2, 'w'); a.blob(9, 6, 2, 2, 'w'); a.blob(7, 4, 1, 1, 'w'); a.line(1, 12, 3, 12, 'n'); });
  ICONS['dumpling-cat'] = paint16(function (a) { a.rect(1, 10, 14, 4, 'n'); a.blob(8, 8, 5, 3, 'w'); a.px(4, 4, 'w'); a.px(12, 4, 'w'); a.px(6, 8, 'k'); a.px(10, 8, 'k'); a.px(8, 9, 'r'); a.line(6, 6, 8, 4, 'S'); a.line(10, 6, 8, 4, 'S'); });
  // v53: Embermarch
  ICONS['smudge-down'] = paint16(function (a) { a.blob(8, 10, 5, 4, 't'); a.blob(5, 6, 3, 3, 't'); a.px(4, 6, 'k'); a.px(3, 8, 'w'); a.rect(5, 13, 2, 2, 't'); a.rect(10, 13, 2, 2, 't'); a.line(12, 9, 15, 5, 't'); });
  ICONS['moss-packed'] = paint16(function (a) { a.rect(2, 7, 12, 8, 'p'); a.rect(2, 10, 12, 1, 'y'); a.line(6, 7, 6, 4, 'E'); a.line(10, 7, 10, 4, 'E'); a.rect(6, 4, 5, 1, 'E'); a.rect(12, 2, 2, 5, 'S'); });
  ICONS['not-a-shawl'] = paint16(function (a) { a.line(1, 3, 7, 9, 'p'); a.line(1, 4, 6, 10, 'p'); a.line(2, 3, 8, 8, 'p'); a.line(15, 3, 9, 9, 'p'); a.line(15, 4, 10, 10, 'p'); a.line(14, 3, 8, 8, 'p'); a.blob(8, 10, 2, 3, 't'); a.px(8, 7, 'y'); });
  ICONS['leaning-hill'] = paint16(function (a) { a.blob(8, 13, 7, 6, 'y'); a.rect(0, 14, 16, 2, 't'); a.px(5, 10, 'k'); a.px(6, 10, 'k'); a.px(10, 7, 'w'); a.px(12, 9, 'w'); });
  ICONS['hill-turns-over'] = paint16(function (a) { a.blob(8, 11, 7, 4, 'y'); a.rect(0, 14, 16, 2, 't'); a.line(3, 3, 12, 3, 'o'); a.px(11, 2, 'o'); a.px(11, 4, 'o'); a.px(10, 1, 'o'); a.px(10, 5, 'o'); });
  ICONS['a-comb-over'] = paint16(function (a) { a.rect(1, 4, 14, 3, 'n'); for (var i = 2; i < 15; i += 2) a.rect(i, 7, 1, 6, 'E'); a.rect(1, 14, 14, 1, 'y'); });
  ICONS['his-own-size'] = paint16(function (a) { a.blob(4, 5, 2, 2, 't'); a.blob(11, 4, 2, 2, 'r'); a.blob(4, 12, 2, 2, 'y'); a.blob(12, 11, 2, 2, 'b'); a.px(8, 8, 'w'); a.px(7, 7, 'w'); a.px(9, 7, 'w'); a.px(7, 9, 'w'); a.px(9, 9, 'w'); });
  ICONS['tea-thimble'] = paint16(function (a) { a.rect(5, 6, 7, 8, 'S'); a.rect(4, 5, 9, 2, 'w'); a.px(6, 9, 'k'); a.px(8, 9, 'k'); a.px(10, 9, 'k'); a.px(7, 11, 'k'); a.px(9, 11, 'k'); a.px(7, 2, 'w'); a.px(9, 1, 'w'); });
  ICONS['just-in-case'] = paint16(function (a) { a.blob(8, 11, 7, 3, 'n'); a.blob(8, 9, 7, 3, 'o'); a.rect(6, 6, 4, 3, 'y'); a.px(12, 11, 'o'); });
  ICONS['under-the-wing'] = paint16(function (a) { a.line(1, 13, 8, 2, 'o'); a.line(8, 2, 15, 13, 'o'); a.line(4, 13, 8, 3, 'n'); a.line(12, 13, 8, 3, 'n'); a.rect(1, 13, 14, 2, 'y'); a.px(7, 10, 'r'); a.px(9, 10, 'r'); a.rect(7, 11, 3, 1, 'r'); a.px(8, 12, 'r'); });
  ICONS['brass-cricket'] = paint16(function (a) { a.blob(7, 9, 4, 2, 'y'); a.blob(11, 8, 2, 2, 'o'); a.px(12, 7, 'k'); a.line(5, 8, 2, 4, 'o'); a.line(2, 4, 1, 12, 'o'); a.line(12, 6, 15, 2, 'o'); });
  ICONS['hay-vole'] = paint16(function (a) { a.line(3, 7, 8, 2, 'n'); a.line(8, 2, 13, 7, 'n'); a.rect(4, 7, 9, 5, 'y'); a.rect(7, 8, 3, 4, 'n'); a.blob(13, 12, 2, 2, 'E'); a.px(14, 11, 'k'); a.rect(5, 12, 2, 2, 'E'); a.rect(10, 12, 2, 2, 'E'); });
  ICONS['kettle-lark'] = paint16(function (a) { a.blob(7, 9, 4, 3, 'n'); a.blob(10, 5, 2, 2, 'n'); a.px(11, 4, 'k'); a.rect(13, 5, 2, 1, 'o'); a.px(9, 2, 'n'); a.line(3, 9, 0, 7, 'E'); a.px(15, 2, 'w'); a.px(14, 1, 'w'); a.rect(6, 12, 1, 3, 'o'); });
  ICONS['pie-magpie'] = paint16(function (a) { a.blob(7, 8, 4, 3, 'k'); a.blob(7, 10, 3, 1, 'w'); a.blob(11, 5, 2, 2, 'k'); a.px(11, 4, 'w'); a.rect(14, 5, 2, 1, 'E'); a.px(14, 7, 'o'); a.line(4, 8, 0, 6, 'b'); a.rect(6, 12, 1, 3, 'E'); a.rect(9, 12, 1, 3, 'E'); });
  // v47
  ICONS['street-bunny'] = ICONS['dust-bunny'];
  ICONS['mill-lane-tidied'] = paint16(function (a) { a.rect(1, 2, 14, 8, 'E'); a.rect(2, 3, 12, 6, 'w'); a.rect(4, 5, 5, 1, 'k'); a.px(11, 5, 'y'); a.px(12, 6, 'y'); a.px(10, 6, 'y'); a.px(11, 6, 'y'); a.rect(7, 10, 2, 6, 'E'); a.rect(5, 11, 5, 3, 'w'); });
  ICONS['wheel-turns'] = paint16(function (a) { a.blob(8, 8, 7, 7, 'E'); a.blob(8, 8, 5, 5, 'c'); a.line(8, 1, 8, 15, 'E'); a.line(1, 8, 15, 8, 'E'); a.line(3, 3, 13, 13, 'E'); a.line(13, 3, 3, 13, 'E'); a.blob(8, 8, 1, 1, 'k'); a.rect(0, 14, 16, 2, 'b'); });
  ICONS['about-now'] = paint16(function (a) { a.blob(8, 8, 7, 7, 'y'); a.blob(8, 8, 5, 5, 'w'); a.line(8, 8, 8, 4, 'k'); a.line(8, 8, 11, 9, 'k'); a.px(8, 8, 'r'); });
  ICONS['fountain-below'] = paint16(function (a) { a.blob(8, 12, 7, 2.6, 'S'); a.blob(8, 12, 5, 1.6, 'b'); a.rect(7, 5, 2, 7, 'S'); a.line(7, 4, 3, 9, 'B'); a.line(9, 4, 13, 9, 'B'); a.px(8, 2, 'w'); a.px(8, 3, 'B'); });
  ICONS['first-flour'] = paint16(function (a) { a.blob(8, 11, 5, 4, 'c'); a.rect(6, 5, 5, 3, 'c'); a.rect(6, 7, 5, 1, 'R'); a.blob(8, 11, 2, 2, 'o'); a.px(3, 4, 'w'); a.px(13, 3, 'w'); a.px(12, 6, 'w'); a.px(8, 2, 'w'); });
  ICONS['paper-windmill'] = paint16(function (a) { a.rect(8, 7, 1, 8, 'E'); a.blob(5, 4, 2, 2, 'r'); a.blob(11, 4, 2, 2, 'w'); a.blob(5, 9, 2, 2, 'w'); a.blob(11, 9, 2, 2, 'r'); a.px(8, 7, 'y'); a.rect(5, 14, 7, 2, 'o'); });
  ICONS['work-song'] = paint16(function (a) { a.blob(7, 11, 6, 4, 'B'); a.px(10, 9, 'k'); a.rect(0, 14, 16, 2, 'b'); a.line(12, 1, 12, 5, 'y'); a.blob(11, 6, 1, 1, 'y'); a.line(6, 2, 6, 5, 'y'); a.blob(5, 5, 1, 1, 'y'); });
  ICONS['pickled-moonlight'] = paint16(function (a) { a.rect(4, 4, 8, 11, 'c'); a.rect(5, 5, 6, 9, 'N'); a.blob(8, 9, 2, 2, 'w'); a.rect(4, 2, 8, 2, 'E'); a.px(2, 6, 'w'); a.px(14, 9, 'w'); a.px(13, 4, 'w'); });
  ICONS['flour-vole'] = paint16(function (a) { a.blob(7, 10, 5, 3, 'w'); a.blob(12, 9, 2, 2, 'w'); a.px(13, 8, 'k'); a.px(14, 9, 'r'); a.px(3, 4, 'w'); a.px(6, 3, 'w'); a.px(10, 4, 'w'); });
  ICONS['sluice-snail'] = paint16(function (a) { a.blob(7, 8, 4, 4, 'b'); a.blob(7, 8, 2, 2, 'B'); a.rect(2, 12, 12, 2, 't'); a.rect(12, 9, 2, 4, 't'); a.px(12, 7, 't'); a.px(14, 7, 't'); });
  ICONS['jar-shrimp'] = paint16(function (a) { a.rect(3, 3, 10, 12, 'B'); a.rect(4, 4, 8, 10, 'b'); a.rect(3, 1, 10, 2, 'E'); a.blob(8, 9, 3, 2, 'o'); a.px(10, 8, 'k'); a.rect(5, 13, 6, 1, 'E'); });
  // v32
  ICONS['heron-tower'] = paint16(function (a) { a.rect(7, 6, 3, 10, 'S'); a.line(8, 6, 9, 2, 'y'); a.line(9, 2, 12, 1, 'y'); a.rect(6, 4, 3, 2, 'y'); a.px(12, 4, 'c'); a.px(12, 6, 'c'); });
  ICONS['statue-wink'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'b'); a.blob(8, 9, 5, 5, 'c'); a.rect(4, 3, 8, 2, 'c'); a.rect(5, 8, 2, 1, 'k'); a.px(10, 8, 'k'); a.rect(6, 12, 4, 1, 'k'); });
  ICONS['dry-bridge-queue'] = paint16(function (a) { a.rect(1, 3, 14, 2, 'S'); a.rect(2, 5, 1, 7, 'k'); a.rect(13, 5, 1, 7, 'k'); a.rect(0, 12, 16, 3, 's'); a.px(8, 7, 'c'); a.px(8, 9, 'c'); });
  ICONS['noble-cloud'] = paint16(function (a) { a.blob(8, 4, 6, 3, 'G'); for (var i = 0; i < 5; i++) a.rect(4 + i * 2, 8, 1, 2, 'c'); a.rect(6, 11, 4, 5, 'i'); a.blob(8, 10, 2, 2, 'E'); });
  ICONS['fountain-rupee'] = paint16(function (a) { a.blob(8, 12, 7, 2.6, 's'); a.blob(8, 12, 5, 1.6, 'b'); a.rect(7, 4, 2, 8, 's'); a.line(8, 4, 10, 1, 'y'); a.rect(11, 6, 4, 3, 'w'); a.px(12, 7, 'k'); });
  ICONS['letter-for-you'] = paint16(function (a) { a.rect(2, 4, 12, 9, 'w'); a.line(2, 4, 8, 9, 'k'); a.line(14, 4, 8, 9, 'k'); a.rect(10, 5, 3, 3, 'B'); a.rect(3, 10, 3, 1, 'c'); a.rect(3, 12, 5, 1, 'c'); });
  ICONS['driest-cake'] = paint16(function (a) { a.blob(8, 7, 6, 6, 'c', false); a.rect(4, 9, 8, 4, 'E'); a.rect(4, 8, 8, 1, 'q'); a.px(8, 7, 'r'); a.rect(2, 13, 12, 2, 'n'); });
  ICONS['gondolier-song'] = paint16(function (a) { a.line(1, 12, 15, 9, 'k'); a.line(1, 13, 15, 10, 'k'); a.rect(5, 4, 3, 5, 'N'); a.rect(4, 3, 5, 1, 'y'); a.px(11, 3, 'w'); a.px(12, 2, 'w'); a.rect(12, 2, 1, 4, 'w'); });
  ICONS['lantern-carp'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'b'); a.blob(8, 8, 6, 4, 'y', false); a.blob(8, 8, 4, 2, 'o'); a.rect(2, 6, 2, 5, 'o'); a.px(10, 7, 'k'); });
  ICONS['choir-frogs'] = paint16(function (a) { a.rect(0, 12, 16, 4, 's'); [3, 8, 13].forEach(function (x, i) { a.blob(x, 10 - i % 2, 2.4, 2, 'T'); a.px(x - 1, 8 - i % 2, 'k'); a.px(x + 1, 8 - i % 2, 'k'); }); a.px(5, 3, 'w'); a.px(10, 2, 'w'); });
  ICONS['spout-gull'] = paint16(function (a) { a.rect(0, 10, 8, 6, 'S'); a.rect(6, 8, 3, 3, 'S'); a.blob(11, 9, 3.4, 2.4, 'w'); a.blob(12, 5, 2, 2, 'w'); a.px(13, 5, 'k'); a.rect(14, 6, 2, 1, 'y'); a.px(8, 11, 'c'); });
  // v33
  ICONS['tower-forwards'] = paint16(function (a) { a.rect(5, 2, 6, 14, 'O'); a.blob(8, 6, 2.6, 2.6, 'w'); a.line(8, 6, 8, 4, 'k'); a.line(8, 6, 10, 6, 'k'); a.px(4, 1, 'y'); a.px(11, 1, 'y'); });
  ICONS['gossip-arch'] = paint16(function (a) { a.rect(1, 3, 5, 13, 'R'); a.rect(10, 3, 5, 13, 'P'); a.rect(5, 2, 6, 3, 'S'); a.rect(2, 5, 3, 3, 'y'); a.rect(11, 5, 3, 3, 'y'); a.px(3, 6, 'c'); a.px(12, 6, 'c'); });
  ICONS['regret-steps'] = paint16(function (a) { for (var i = 0; i < 6; i++) a.rect(1 + i * 2, 14 - i * 2, 14 - i * 2, 2, 'S'); a.rect(13, 1, 1, 4, 'k'); a.px(13, 1, 'y'); });
  ICONS['lamp-chat'] = paint16(function (a) { a.rect(11, 3, 1, 12, 'k'); a.rect(9, 1, 5, 3, 'k'); a.px(11, 2, 'y'); a.blob(5, 11, 3, 3, 'O'); a.blob(5, 8, 2, 2, 'c'); a.line(3, 6, 7, 6, 'k'); });
  ICONS['cousin-letter'] = paint16(function (a) { a.rect(1, 3, 6, 9, 'w'); a.rect(9, 3, 6, 9, 'w'); for (var i = 0; i < 3; i++) { a.rect(2, 5 + i * 2, 4, 1, 'k'); a.rect(10, 5 + i * 2, 4, 1, 'k'); } a.px(4, 3, 'y'); a.px(12, 3, 'y'); });
  ICONS['raining-umbrella'] = paint16(function (a) { a.blob(8, 5, 6, 3, 'b'); a.rect(8, 5, 1, 9, 'k'); a.px(9, 14, 'k'); for (var i = 0; i < 4; i++) a.px(4 + i * 3, 9 + (i % 2), 's'); });
  ICONS['drying-book'] = paint16(function (a) { a.line(0, 3, 15, 3, 'k'); a.rect(4, 4, 4, 6, 'R'); a.rect(8, 4, 4, 6, 'b'); a.px(8, 3, 'y'); a.px(6, 12, 's'); a.px(9, 14, 's'); });
  ICONS['rare-books'] = paint16(function (a) { a.rect(2, 1, 12, 14, 'R'); a.rect(3, 2, 10, 12, 'c'); a.rect(6, 9, 4, 4, 'b'); a.px(8, 14, 's'); a.px(7, 15, 's'); });
  ICONS['wrong-bell'] = paint16(function (a) { a.rect(7, 1, 2, 2, 'k'); a.blob(8, 7, 4, 5, 'y'); a.rect(3, 11, 10, 2, 'o'); a.px(8, 14, 'k'); a.px(13, 3, 'r'); a.px(14, 2, 'r'); });
  ICONS['gargoyle-umbrella'] = paint16(function (a) { a.blob(7, 11, 5, 4, 'g'); a.px(5, 10, 'k'); a.px(9, 10, 'k'); a.line(11, 4, 11, 10, 'k'); a.blob(11, 4, 3, 2, 'p'); });
  ICONS['frog-chorus'] = paint16(function (a) { for (var i = 0; i < 3; i++) { a.blob(3 + i * 5, 11, 2, 2, 't'); a.px(2 + i * 5, 9, 'w'); a.px(4 + i * 5, 9, 'w'); } a.px(4, 3, 'k'); a.line(4, 3, 4, 6, 'k'); a.px(10, 2, 'k'); a.line(10, 2, 10, 5, 'k'); });
  ICONS['rose-window'] = paint16(function (a) { a.blob(8, 8, 7, 7, 'P'); a.blob(8, 8, 5, 5, 'v'); a.blob(8, 8, 3, 3, 'b'); a.blob(8, 8, 1, 1, 'y'); a.line(1, 8, 15, 8, 'k'); a.line(8, 1, 8, 15, 'k'); });
  ICONS['choir-finish'] = paint16(function (a) { a.rect(2, 4, 12, 9, 'w'); a.line(3, 6, 12, 6, 'S'); a.line(3, 8, 12, 8, 'S'); a.line(3, 10, 12, 10, 'S'); a.px(5, 7, 'k'); a.px(8, 9, 'k'); a.rect(12, 5, 1, 6, 'k'); a.rect(13, 5, 1, 6, 'k'); });
  ICONS['smallest-bell'] = paint16(function (a) { a.line(8, 1, 8, 5, 'o'); a.blob(8, 7, 2, 2, 'y'); a.blob(4, 12, 3, 2, 'k'); a.px(2, 10, 'k'); a.px(5, 10, 'k'); a.px(3, 12, 'y'); });
  ICONS['overdue-book'] = paint16(function (a) { a.rect(2, 3, 10, 11, 'R'); a.rect(3, 4, 8, 9, 'l'); a.rect(9, 9, 6, 5, 'w'); a.line(10, 11, 14, 11, 'k'); a.px(10, 10, 'k'); });
  ICONS['spout-sparrow'] = paint16(function (a) { a.blob(8, 11, 6, 4, 'g'); a.blob(9, 6, 3, 2, 'n'); a.px(10, 5, 'k'); a.px(12, 6, 'o'); a.line(1, 12, 3, 15, 'c'); a.line(2, 12, 4, 15, 'c'); });
  ICONS['staff-snail'] = paint16(function (a) { for (var i = 0; i < 5; i++) a.line(0, 3 + i * 2, 15, 3 + i * 2, 'c'); a.px(4, 5, 'k'); a.px(7, 9, 'k'); a.blob(11, 12, 3, 2, 'n'); a.rect(6, 14, 8, 1, 'g'); });
  ICONS['bell-moth'] = paint16(function (a) { a.blob(5, 8, 3, 4, 'E'); a.blob(11, 8, 3, 4, 'E'); a.rect(8, 5, 1, 7, 'N'); a.px(7, 4, 'k'); a.px(9, 4, 'k'); a.px(13, 2, 'y'); });
  ICONS['stilt-late'] = paint16(function (a) { a.rect(3, 6, 3, 8, 'v'); a.rect(10, 5, 3, 8, 'v'); a.blob(4, 4, 2, 2, 'y'); a.blob(11, 3, 2, 2, 'y'); a.px(13, 14, 'o'); a.px(5, 15, 'k'); a.px(12, 14, 'k'); });
  ICONS['topiary-duck'] = paint16(function (a) { a.blob(8, 10, 5, 4, 't'); a.blob(5, 6, 3, 3, 't'); a.rect(1, 6, 2, 1, 'o'); a.rect(4, 1, 4, 2, 'y'); a.px(2, 8, 'b'); a.px(2, 10, 'b'); a.rect(5, 14, 7, 2, 'S'); });
  ICONS['dry-fountain'] = paint16(function (a) { a.rect(2, 12, 12, 3, 'S'); a.rect(5, 8, 6, 2, 'S'); a.rect(7, 4, 2, 9, 'S'); a.rect(6, 3, 4, 1, 'y'); a.px(4, 12, 'b'); a.px(11, 13, 'b'); });
  ICONS['maze-centre'] = paint16(function (a) { a.rect(1, 1, 14, 14, 't'); a.rect(3, 3, 10, 10, 'E'); a.rect(5, 5, 6, 6, 't'); a.rect(7, 7, 2, 2, 'w'); a.rect(7, 13, 2, 2, 'E'); a.rect(11, 5, 2, 2, 'E'); });
  ICONS['balcony-wave'] = paint16(function (a) { a.rect(6, 1, 4, 2, 'y'); a.px(8, 0, 'y'); a.blob(8, 5, 2, 2, 'n'); a.rect(5, 8, 6, 5, 'v'); a.rect(11, 4, 1, 4, 'n'); a.rect(2, 13, 12, 1, 'y'); a.px(8, 2, 'b'); });
  ICONS['throne-towel'] = paint16(function (a) { a.rect(4, 1, 8, 9, 'y'); a.rect(5, 2, 6, 7, 'v'); a.rect(3, 9, 10, 3, 'y'); a.rect(4, 12, 1, 3, 'y'); a.rect(11, 12, 1, 3, 'y'); a.rect(5, 9, 6, 1, 'w'); });
  ICONS['portrait-cloud'] = paint16(function (a) { a.rect(1, 3, 6, 9, 'y'); a.rect(2, 4, 4, 7, 'N'); a.rect(9, 3, 6, 9, 'y'); a.rect(10, 4, 4, 7, 'N'); a.blob(8, 2, 2, 1, 'w'); a.px(7, 4, 'b'); a.px(9, 4, 'b'); });
  ICONS['sock-ledger'] = paint16(function (a) { a.rect(2, 2, 10, 12, 'E'); a.line(4, 5, 10, 5, 'k'); a.line(4, 8, 10, 8, 'k'); a.rect(10, 9, 3, 5, 'R'); a.rect(12, 12, 3, 2, 'R'); });
  ICONS['royal-koi'] = paint16(function (a) { a.blob(8, 8, 5, 2, 'y'); a.rect(6, 7, 2, 2, 'v'); a.rect(1, 6, 2, 5, 'o'); a.px(12, 7, 'k'); a.rect(5, 2, 6, 1, 'y'); a.px(5, 1, 'y'); a.px(8, 1, 'y'); a.px(10, 1, 'y'); });
  ICONS['drizzle-peacock'] = paint16(function (a) { for (var i = 0; i < 5; i++) { a.line(8, 12, 2 + i * 3, 2, 'b'); a.px(2 + i * 3, 2, 'w'); } a.blob(9, 12, 2, 2, 'B'); a.px(11, 9, 'B'); a.px(12, 9, 'o'); });
  ICONS['moat-newt'] = paint16(function (a) { a.rect(7, 3, 2, 9, 'o'); a.rect(6, 2, 4, 2, 'o'); a.px(6, 2, 'k'); a.px(9, 2, 'k'); a.px(5, 6, 'o'); a.px(10, 6, 'o'); a.px(5, 10, 'o'); a.px(10, 10, 'o'); a.px(8, 13, 'o'); });
  ICONS['telescope-pier'] = paint16(function (a) { a.line(2, 12, 11, 4, 'y'); a.line(3, 12, 12, 4, 'o'); a.rect(11, 2, 3, 3, 'b'); a.line(6, 9, 4, 15, 'k'); a.line(6, 9, 9, 15, 'k'); a.blob(12, 12, 3, 1, 'v'); });
  ICONS['sunken-wink'] = paint16(function (a) { a.blob(8, 8, 6, 7, 'S'); a.rect(4, 6, 3, 1, 'k'); a.px(10, 6, 'k'); a.px(11, 6, 'k'); a.line(5, 11, 11, 11, 'k'); a.px(4, 10, 'k'); a.px(12, 10, 'k'); a.rect(1, 14, 14, 1, 'b'); });
  ICONS['door-on-water'] = paint16(function (a) { a.rect(4, 1, 8, 10, 'E'); a.rect(5, 2, 6, 9, 'R'); a.px(9, 6, 'y'); a.rect(0, 11, 16, 5, 'b'); a.blob(8, 12, 3, 1, 'E'); });
  ICONS['passage-under'] = paint16(function (a) { a.rect(1, 3, 14, 3, 'S'); a.rect(1, 6, 3, 8, 'S'); a.rect(12, 6, 3, 8, 'S'); a.line(6, 8, 6, 12, 'v'); a.blob(6, 8, 2, 1, 'v'); a.line(10, 8, 10, 12, 'v'); a.blob(10, 8, 2, 1, 'P'); a.rect(1, 14, 14, 2, 'b'); });
  ICONS['diver-wave'] = paint16(function (a) { a.rect(0, 9, 16, 7, 'b'); a.blob(4, 4, 1, 1, 'w'); a.blob(7, 2, 1, 1, 'w'); a.blob(10, 4, 1, 1, 'w'); a.blob(13, 2, 1, 1, 'w'); a.blob(8, 12, 2, 2, 'y'); });
  ICONS['level-gauge'] = paint16(function (a) { a.rect(6, 0, 4, 16, 'w'); for (var i = 1; i < 15; i += 3) a.px(7, i, 'k'); a.rect(5, 8, 6, 1, 'R'); a.rect(0, 9, 16, 7, 'b'); });
  ICONS['level-bubble'] = paint16(function (a) { a.rect(1, 6, 14, 5, 'E'); a.rect(5, 7, 6, 3, 't'); a.rect(7, 8, 2, 1, 'w'); });
  ICONS['bells-hum'] = paint16(function (a) { a.blob(4, 7, 2, 3, 'y'); a.blob(8, 6, 3, 4, 'y'); a.blob(12, 7, 2, 3, 'y'); a.rect(2, 13, 12, 2, 'E'); a.px(2, 2, 'w'); a.px(14, 1, 'w'); });
  ICONS['ferry-timetable'] = paint16(function (a) { a.rect(2, 2, 12, 12, 'E'); a.rect(3, 3, 10, 10, 'w'); a.line(4, 5, 11, 5, 'k'); a.line(4, 8, 11, 8, 'k'); a.line(4, 11, 8, 11, 'R'); });
  ICONS['lamp-eel'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'N'); for (var i = 0; i < 12; i++) a.px(2 + i, 8 + Math.round(Math.sin(i * 0.7) * 2), 'B'); a.blob(13, 7, 2, 2, 'y'); });
  ICONS['puddle-crab'] = paint16(function (a) { a.blob(8, 12, 6, 2, 'b'); a.blob(8, 9, 4, 2, 'R'); a.px(3, 7, 'R'); a.px(13, 7, 'R'); a.px(7, 7, 'k'); a.px(9, 7, 'k'); });
  ICONS['gauge-frog'] = paint16(function (a) { a.rect(7, 6, 3, 10, 'w'); a.blob(8, 4, 3, 2, 't'); a.px(6, 2, 'w'); a.px(10, 2, 'w'); a.rect(6, 11, 5, 1, 'R'); });
  ICONS['hat-goats'] = paint16(function (a) { a.blob(5, 11, 3, 2, 'w'); a.blob(11, 11, 3, 2, 'w'); a.rect(3, 6, 5, 2, 'v'); a.rect(9, 6, 5, 2, 'y'); a.rect(1, 13, 14, 2, 'S'); });
  ICONS['mossback-boulder'] = paint16(function (a) { a.rect(0, 10, 16, 6, 'b'); a.blob(8, 9, 6, 3, 't'); a.px(12, 8, 'w'); a.px(12, 8, 'k'); a.px(5, 7, 'y'); });
  ICONS['skate-figure'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'w'); a.blob(5, 8, 3, 3, 'b'); a.blob(11, 8, 3, 3, 'b'); a.blob(5, 8, 2, 2, 'w'); a.blob(11, 8, 2, 2, 'w'); });
  ICONS['star-rock'] = paint16(function (a) { a.blob(8, 10, 4, 3, 'S'); a.px(7, 9, 'w'); a.px(8, 3, 'y'); a.px(7, 4, 'y'); a.px(9, 4, 'y'); a.px(8, 5, 'y'); });
  ICONS['guest-book'] = paint16(function (a) { a.rect(2, 3, 12, 10, 'w'); a.line(8, 3, 8, 12, 'k'); a.px(4, 6, 'E'); a.px(5, 8, 'E'); a.px(10, 6, 'E'); a.px(11, 8, 'E'); });
  ICONS['seventh-pancake'] = paint16(function (a) { for (var i = 0; i < 7; i++) a.rect(3, 13 - i * 2, 10, 1, i % 2 ? 'o' : 'y'); a.blob(8, 2, 2, 1, 'y'); });
  ICONS['boot-catch'] = paint16(function (a) { a.rect(4, 2, 5, 10, 'E'); a.rect(4, 10, 9, 3, 'E'); a.blob(11, 6, 2, 1, 'b'); a.px(12, 5, 'k'); });
  ICONS['mossback'] = paint16(function (a) { a.rect(0, 11, 16, 5, 'b'); a.blob(7, 10, 6, 3, 't'); a.blob(14, 9, 2, 2, 'g'); a.px(3, 8, 'y'); a.px(5, 8, 'y'); });
  ICONS['mirror-trout'] = paint16(function (a) { a.blob(8, 8, 6, 2, 'b'); a.rect(4, 7, 7, 1, 'w'); a.rect(1, 6, 2, 4, 'B'); a.px(13, 7, 'k'); });
  ICONS['cone-hopper'] = paint16(function (a) { a.blob(8, 9, 4, 5, 'E'); for (var i = 0; i < 4; i++) a.rect(5, 6 + i * 2, 7, 1, 'o'); a.px(6, 5, 'w'); a.px(10, 5, 'w'); a.rect(2, 13, 3, 1, 't'); a.rect(11, 13, 3, 1, 't'); });
  ICONS['goat-roll-call'] = paint16(function (a) { a.blob(5, 10, 3, 2, 'w'); a.blob(11, 10, 3, 2, 'w'); a.px(6, 12, 'y'); a.px(12, 12, 'y'); a.rect(7, 2, 2, 5, 'E'); a.px(9, 2, 'E'); a.rect(1, 14, 14, 2, 't'); });
  ICONS['marmot-pretend'] = paint16(function (a) { a.rect(6, 5, 5, 9, 'o'); a.blob(8, 4, 2, 2, 'o'); a.px(7, 3, 'k'); a.px(12, 2, 'w'); a.px(13, 1, 'w'); a.rect(3, 14, 10, 1, 'E'); });
  ICONS['meadow-crown'] = paint16(function (a) { for (var i = 0; i < 6; i++) { a.px(2 + i * 2, 8 - (i % 2), 'w'); a.px(3 + i * 2, 8, 'y'); } a.rect(1, 11, 14, 4, 'g'); });
  ICONS['song-sheet'] = paint16(function (a) { a.rect(3, 2, 10, 12, 'w'); for (var i = 0; i < 5; i++) a.rect(4, 4 + i * 2, 7 - (i % 2) * 2, 1, 'E'); a.rect(4, 6, 8, 1, 'r'); });
  ICONS['goat-kettle'] = paint16(function (a) { a.blob(8, 10, 5, 4, 'g'); a.rect(12, 7, 3, 2, 'g'); a.px(6, 4, 'E'); a.px(9, 4, 'E'); a.px(14, 6, 'w'); a.px(15, 5, 'w'); });
  ICONS['sorry-rocks'] = paint16(function (a) { a.blob(5, 11, 3, 3, 'g'); a.blob(11, 11, 3, 3, 'g'); a.px(4, 11, 'k'); a.px(6, 11, 'k'); a.px(10, 11, 'k'); a.px(12, 11, 'k'); a.rect(3, 2, 10, 4, 'w'); });
  ICONS['otter-slide'] = paint16(function (a) { a.rect(6, 0, 4, 16, 'B'); a.rect(7, 4, 2, 7, 'o'); a.blob(8, 11, 2, 2, 'o'); a.px(7, 11, 'k'); });
  ICONS['dwarf-nod'] = paint16(function (a) { a.rect(5, 2, 6, 3, 'g'); a.px(8, 1, 'y'); a.blob(8, 6, 2, 2, 'o'); a.rect(5, 7, 6, 6, 'r'); a.rect(4, 12, 8, 3, 'B'); });
  ICONS['lift-bell'] = paint16(function (a) { a.rect(8, 0, 1, 5, 'E'); a.rect(4, 5, 9, 8, 'o'); a.rect(4, 8, 9, 1, 'E'); a.blob(13, 3, 2, 2, 'y'); });
  ICONS['winch-log'] = paint16(function (a) { a.rect(2, 3, 12, 10, 'w'); a.line(8, 3, 8, 12, 'k'); a.rect(3, 6, 4, 1, 'E'); a.rect(9, 6, 4, 1, 'E'); a.px(11, 10, 'y'); });
  ICONS['bell-bees'] = paint16(function (a) { a.rect(6, 6, 5, 3, 'y'); a.rect(8, 6, 1, 3, 'k'); a.rect(7, 4, 3, 2, 'w'); a.blob(8, 13, 3, 2, 'v'); });
  ICONS['marmot-sentry'] = paint16(function (a) { a.rect(6, 5, 5, 9, 'o'); a.blob(8, 4, 2, 2, 'o'); a.px(9, 3, 'k'); a.rect(3, 14, 10, 1, 'E'); });
  ICONS['cloud-sheep'] = paint16(function (a) { a.blob(7, 7, 5, 3, 'w'); a.blob(12, 7, 2, 2, 'g'); a.px(5, 11, 'g'); a.px(9, 11, 'g'); });
  ICONS['ledge-swift'] = paint16(function (a) { a.rect(6, 7, 4, 2, 'k'); a.rect(2, 5, 4, 1, 'k'); a.rect(10, 5, 4, 1, 'k'); a.px(10, 7, 'w'); });
  ICONS['falls-otter'] = paint16(function (a) { a.rect(2, 9, 10, 3, 'o'); a.blob(13, 9, 2, 2, 'o'); a.px(14, 8, 'k'); a.rect(1, 12, 14, 1, 'B'); });
  ICONS['crag-lizard'] = paint16(function (a) { a.rect(3, 7, 8, 2, 'g'); a.rect(11, 7, 3, 2, 'g'); a.px(13, 7, 'k'); a.rect(1, 8, 2, 1, 'g'); a.px(5, 10, 'g'); a.px(9, 10, 'g'); a.px(5, 5, 'g'); a.px(9, 5, 'g'); });
  ICONS['beard-compliment'] = paint16(function (a) { a.rect(5, 2, 6, 3, 'g'); a.blob(8, 6, 2, 2, 'o'); a.rect(5, 7, 6, 7, 'l'); a.px(13, 3, 'q'); a.px(14, 2, 'q'); a.px(12, 2, 'q'); });
  ICONS['theory-board'] = paint16(function (a) { a.rect(1, 2, 14, 11, 'n'); for (var i = 0; i < 6; i++) a.rect(2 + (i % 3) * 4, 3 + Math.floor(i / 3) * 5, 3, 4, 'w'); a.rect(3, 13, 1, 3, 'N'); a.rect(12, 13, 1, 3, 'N'); });
  ICONS['gatekeeper-halt'] = paint16(function (a) { a.rect(2, 3, 4, 3, 'g'); a.rect(2, 6, 4, 6, 'b'); a.rect(10, 3, 4, 3, 'y'); a.rect(10, 6, 4, 6, 'r'); a.rect(3, 8, 2, 4, 'w'); a.rect(11, 8, 2, 4, 'N'); });
  ICONS['colder-lantern'] = paint16(function (a) { a.rect(5, 4, 6, 9, 'G'); a.rect(6, 5, 4, 6, 'c'); a.rect(4, 3, 8, 1, 'G'); a.rect(7, 1, 2, 2, 'G'); });
  ICONS['coracle-spin'] = paint16(function (a) { a.blob(8, 9, 6, 3, 'n'); a.blob(8, 8, 4, 2, 'N'); a.px(3, 4, 'c'); a.px(13, 4, 'c'); a.px(8, 2, 'c'); });
  ICONS['stern-notice'] = paint16(function (a) { a.rect(3, 1, 10, 14, 'w'); for (var i = 0; i < 6; i++) a.rect(4, 3 + i * 2, 7 - (i % 2), 1, 'k'); a.rect(4, 13, 4, 1, 'r'); });
  ICONS['forty-years'] = paint16(function (a) { a.rect(1, 2, 14, 11, 'k'); a.rect(8, 3, 1, 9, 'w'); for (var i = 0; i < 8; i++) { a.px(2 + (i % 3) * 2, 4 + Math.floor(i / 3) * 2, 'w'); a.px(10 + (i % 3) * 2, 4 + Math.floor(i / 3) * 2, 'w'); } });
  ICONS['lantern-mark'] = paint16(function (a) { a.rect(5, 4, 6, 9, 'y'); a.rect(6, 5, 4, 6, 'Y'); a.rect(4, 3, 8, 1, 'o'); a.px(8, 14, 'y'); a.px(7, 15, 'y'); a.px(9, 15, 'y'); });
  ICONS['glowfish'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'k'); a.blob(8, 8, 4, 2, 'y'); a.rect(2, 7, 2, 3, 'y'); a.rect(6, 8, 4, 1, 'Y'); a.px(11, 7, 'k'); });
  ICONS['hall-moth'] = paint16(function (a) { a.rect(7, 5, 2, 6, 'n'); a.rect(2, 4, 5, 4, 'E'); a.rect(9, 4, 5, 4, 'E'); a.px(8, 13, 'y'); });
  ICONS['cave-cricket'] = paint16(function (a) { a.rect(4, 7, 7, 3, 'n'); a.px(11, 7, 'k'); a.rect(2, 4, 1, 5, 'n'); a.rect(12, 4, 1, 4, 'N'); a.px(5, 10, 'N'); a.px(9, 10, 'N'); });
  ICONS['they-agreed'] = paint16(function (a) { a.rect(2, 4, 4, 3, 'g'); a.rect(2, 7, 4, 6, 'b'); a.rect(10, 4, 4, 3, 'y'); a.rect(10, 7, 4, 6, 'r'); a.rect(6, 9, 4, 1, 'w'); a.px(8, 2, 'Y'); });
  ICONS['cart-loop'] = paint16(function (a) { for (var i = 0; i < 24; i++) { var an = i / 24 * Math.PI * 2; a.px(8 + Math.round(Math.cos(an) * 6), 8 + Math.round(Math.sin(an) * 4), 'g'); } a.rect(5, 2, 6, 3, 'G'); a.px(6, 5, 'k'); a.px(10, 5, 'k'); });
  ICONS['blue-fire'] = paint16(function (a) { a.rect(2, 9, 12, 6, 'G'); a.rect(5, 10, 6, 4, 'k'); a.rect(6, 11, 4, 3, 'b'); a.px(7, 9, 'c'); a.px(9, 8, 'c'); a.px(8, 7, 'm'); });
  ICONS['crystal-echo'] = paint16(function (a) { a.rect(6, 4, 4, 10, 'u'); a.rect(7, 2, 2, 2, 'm'); a.px(2, 6, 'c'); a.px(13, 6, 'c'); a.px(1, 9, 'c'); a.px(14, 9, 'c'); });
  ICONS['anvil-song'] = paint16(function (a) { a.rect(3, 8, 10, 3, 'G'); a.rect(6, 11, 4, 3, 'k'); a.rect(1, 8, 3, 2, 'G'); a.px(11, 4, 'y'); a.rect(12, 2, 1, 3, 'y'); a.px(5, 5, 'y'); a.rect(6, 3, 1, 3, 'y'); });
  ICONS['salamander-nap'] = paint16(function (a) { a.rect(0, 10, 16, 6, 'k'); a.rect(3, 9, 9, 3, 'i'); a.rect(11, 8, 3, 2, 'i'); a.px(13, 8, 'k'); a.px(14, 6, 'g'); a.px(15, 5, 'g'); });
  ICONS['cart-names'] = paint16(function (a) { a.rect(2, 6, 12, 6, 'G'); a.rect(3, 3, 10, 3, 'y'); a.rect(4, 4, 6, 1, 'k'); a.px(4, 13, 'k'); a.px(11, 13, 'k'); a.rect(10, 0, 4, 2, 'p'); });
  ICONS['hundred-bowls'] = paint16(function (a) { for (var i = 0; i < 9; i++) a.rect(1 + (i % 3) * 5, 2 + Math.floor(i / 3) * 4, 4, 2, 'w'); a.px(14, 14, 'y'); });
  ICONS['forge-salamander'] = paint16(function (a) { a.rect(3, 8, 9, 3, 'i'); a.rect(11, 7, 3, 3, 'i'); a.px(13, 7, 'k'); a.rect(1, 9, 2, 1, 'i'); a.px(5, 11, 'O'); a.px(9, 11, 'O'); });
  ICONS['ember-beetle'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'k'); a.blob(8, 8, 4, 3, 'O'); a.px(8, 6, 'Y'); a.px(4, 11, 'N'); a.px(12, 11, 'N'); });
  ICONS['crystal-snail'] = paint16(function (a) { a.blob(9, 7, 4, 4, 'u'); a.px(9, 7, 'm'); a.rect(2, 11, 11, 2, 'g'); a.rect(2, 8, 1, 3, 'g'); });
  ICONS['flue-permission'] = paint16(function (a) { for (var i = 0; i < 6; i++) a.rect(4 + i, 13 - i * 2, 7, 1, 'g'); a.blob(12, 2, 2, 2, 'Y'); a.rect(1, 12, 3, 3, 'G'); a.px(2, 11, 'O'); });
  ICONS['star-home'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'P'); a.blob(8, 7, 3, 3, 'y'); a.px(8, 7, 'Y'); a.px(3, 3, 'w'); a.px(13, 4, 'w'); a.px(4, 12, 'w'); a.px(12, 13, 'w'); });
  ICONS['watch-rota'] = paint16(function (a) { a.rect(2, 1, 12, 14, 'w'); for (var i = 0; i < 5; i++) a.rect(3, 3 + i * 2, 8, 1, 'k'); a.rect(3, 13, 9, 1, 'b'); });
  ICONS['warm-bowl'] = paint16(function (a) { a.blob(8, 10, 5, 2, 'y'); a.rect(4, 9, 8, 1, 'Y'); a.px(7, 6, 'g'); a.px(9, 5, 'g'); });
  ICONS['oldest-chart'] = paint16(function (a) { a.rect(1, 1, 14, 14, 'E'); for (var i = 0; i < 10; i++) a.px(2 + (i * 5) % 12, 2 + (i * 7) % 12, 'k'); a.blob(9, 8, 2, 2, 'r'); a.px(9, 8, 'E'); });
  ICONS['watch-log'] = paint16(function (a) { a.rect(2, 3, 12, 10, 'w'); a.line(8, 3, 8, 12, 'k'); a.rect(3, 6, 4, 1, 'k'); a.rect(9, 6, 4, 1, 'k'); a.px(11, 10, 'y'); a.px(5, 10, 'k'); });
  ICONS['new-star'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'B'); a.px(8, 5, 'Y'); a.rect(7, 6, 3, 1, 'y'); a.px(8, 7, 'y'); a.rect(1, 13, 14, 3, 'G'); a.rect(5, 10, 2, 3, 'G'); a.rect(10, 11, 2, 2, 'G'); });
  ICONS['star-visit'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'P'); a.blob(9, 6, 2, 2, 'y'); a.px(9, 6, 'Y'); a.rect(2, 11, 4, 5, 'G'); a.rect(10, 10, 4, 6, 'G'); a.px(3, 9, 'G'); a.px(11, 8, 'G'); });
  ICONS['forty-goats'] = paint16(function (a) { for (var i = 0; i < 4; i++) a.blob(3 + i * 3, 10 + (i % 2), 2, 2, 'w'); a.px(4, 12, 'y'); a.px(10, 12, 'y'); a.rect(2, 6, 3, 2, 'v'); a.rect(11, 6, 3, 2, 'y'); a.px(8, 2, 'Y'); });
  ICONS['sleep-sparks'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'k'); a.px(4, 4, 'Y'); a.px(10, 3, 'y'); a.px(7, 8, 'Y'); a.px(12, 9, 'y'); a.px(5, 12, 'y'); a.rect(6, 8, 3, 1, 'y'); a.rect(7, 7, 1, 3, 'y'); });
  ICONS['summit-finch'] = paint16(function (a) { a.blob(8, 9, 5, 4, 'l'); a.blob(8, 7, 3, 2, 'E'); a.px(9, 6, 'k'); a.rect(11, 7, 2, 1, 'y'); a.rect(1, 13, 14, 2, 'w'); });
  ICONS['glass-wing-moth'] = paint16(function (a) { a.rect(7, 5, 2, 7, 'y'); a.rect(2, 4, 5, 5, 'c'); a.rect(9, 4, 5, 5, 'c'); a.px(4, 6, 'w'); a.px(11, 6, 'w'); });
  ICONS['tick-pigeon'] = paint16(function (a) { a.blob(7, 10, 4, 3, 'S'); a.blob(11, 7, 2, 2, 'S'); a.px(12, 6, 'k'); a.px(13, 7, 'y'); a.rect(5, 13, 1, 2, 'R'); a.rect(8, 13, 1, 2, 'R'); });
  ICONS['gutter-newt'] = paint16(function (a) { a.rect(2, 0, 2, 16, 'S'); a.rect(7, 4, 2, 9, 'O'); a.rect(6, 3, 4, 2, 'O'); a.px(6, 3, 'k'); a.px(9, 3, 'k'); a.px(5, 6, 'O'); a.px(10, 10, 'O'); });
  ICONS['inkfish'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'b'); for (var i = 0; i < 10; i++) a.px(i, 9 + Math.round(Math.sin(i) * 2), 'k'); a.blob(12, 8, 3, 2, 'k'); a.px(13, 7, 'w'); });
  ICONS['stairs-upside-reader'] = paint16(function (a) { a.rect(1, 1, 14, 3, 'g'); a.rect(1, 1, 14, 1, 'w'); a.rect(5, 4, 5, 6, 'p'); a.rect(6, 10, 3, 3, 's'); a.px(6, 11, 'k'); a.px(8, 11, 'k'); a.rect(5, 13, 5, 2, 'p'); a.px(7, 15, 'P'); a.rect(10, 6, 3, 3, 'r'); a.px(11, 6, 'w'); });
  ICONS['barn-loft-cat'] = paint16(function (a) { a.rect(0, 0, 16, 16, 'R'); a.rect(3, 2, 10, 8, 'c'); a.blob(8, 7, 2.6, 2.4, 'g'); a.px(6, 4, 'g'); a.px(10, 4, 'g'); a.px(7, 6, 'y'); a.px(9, 6, 'y'); a.rect(4, 11, 8, 4, 'y'); a.rect(4, 12, 8, 1, 'o'); });
  ICONS['barn-houdini-latch'] = paint16(function (a) { a.rect(2, 6, 12, 9, 'n'); a.rect(3, 8, 10, 6, 'N'); a.rect(4, 11, 8, 2, 'y'); a.rect(12, 9, 2, 2, 'g'); a.px(6, 4, 'o'); a.px(8, 2, 'o'); a.px(7, 0, 'o'); a.px(5, 5, 'o'); a.px(9, 3, 'o'); });
  ICONS['shed-patient-spider'] = paint16(function (a) { for (var i = 0; i < 16; i += 3) { a.line(0, i, 15, i, 'g'); a.line(i, 0, i, 15, 'g'); } a.rect(3, 4, 2, 7, 'w'); a.rect(8, 4, 2, 7, 'w'); a.rect(3, 7, 7, 2, 'w'); a.rect(12, 4, 2, 7, 'w'); a.blob(13, 13, 1.6, 1.4, 'k'); });
  ICONS['dive-octopus-ink'] = paint16(function (a) { a.blob(8, 7, 6, 5, 'P'); a.px(5, 5, 'w'); a.px(10, 5, 'w'); a.px(4, 8, 'w'); a.line(5, 9, 10, 9, 'w'); a.px(11, 8, 'w'); a.blob(8, 14, 2, 1.2, 'p'); });
  ICONS['velmarrow-postcard'] = paint16(function (a) { a.rect(1, 3, 14, 10, 'k'); a.rect(2, 4, 12, 8, 'w'); a.rect(2, 4, 7, 8, 'c'); a.rect(3, 9, 5, 2, 'b'); a.rect(4, 6, 1, 3, 's'); a.rect(6, 5, 1, 4, 's'); a.rect(10, 5, 3, 1, 'G'); a.rect(10, 7, 3, 1, 'G'); a.rect(12, 4, 2, 2, 'r'); a.px(3, 5, 'a'); a.px(8, 6, 'a'); });
  ICONS['teacup-crab'] = paint16(function (a) { a.rect(3, 6, 9, 7, 'k'); a.rect(4, 6, 7, 6, 'w'); a.rect(4, 9, 7, 1, 'b'); a.rect(12, 7, 2, 4, 'k'); a.px(5, 3, 'r'); a.px(9, 3, 'r'); a.px(5, 4, 'r'); a.px(9, 4, 'r'); a.px(1, 11, 'O'); a.px(14, 12, 'O'); a.px(3, 14, 'r'); a.px(11, 14, 'r'); });
  ICONS['puff-pufferfish'] = paint16(function (a) { a.blob(8, 8, 5.5, 5, 'y'); a.rect(4, 10, 8, 2, 'e'); a.px(10, 6, 'k'); a.px(13, 9, 'r'); a.px(8, 1, 'o'); a.px(2, 4, 'o'); a.px(14, 4, 'o'); a.px(1, 9, 'o'); a.px(4, 14, 'o'); a.px(12, 14, 'o'); });
  ICONS['light-jelly'] = paint16(function (a) { a.blob(8, 5, 5, 3.4, 'p'); a.rect(5, 3, 3, 1, 'z'); a.rect(3, 8, 11, 1, 'P'); for (var i = 4; i < 13; i += 2) a.line(i, 9, i + (i % 4 ? 1 : -1), 15, 'j'); });
  ICONS['slow-starfish'] = paint16(function (a) { a.line(8, 1, 8, 8, 'O'); a.line(7, 1, 7, 8, 'O'); a.line(1, 6, 14, 6, 'O'); a.line(1, 7, 14, 7, 'O'); a.line(7, 8, 3, 14, 'O'); a.line(8, 8, 12, 14, 'O'); a.line(8, 9, 4, 14, 'O'); a.line(7, 9, 11, 14, 'O'); a.px(7, 6, 'y'); a.px(8, 7, 'l'); });
  ICONS['dive-left-boots'] = paint16(function (a) { a.rect(1,8,14,7,'n'); a.rect(1,6,14,3,'N'); a.rect(1,10,14,1,'y'); a.rect(3,2,2,5,'N'); a.rect(3,6,4,2,'N'); a.rect(8,1,2,5,'N'); a.rect(8,5,4,2,'N'); });
  ICONS['grounds-bowing-dummy'] = paint16(function (a) { a.rect(7,6,2,9,'n'); a.blob(8,6,3,2.6,'y'); a.blob(5,4,2,2,'y'); a.rect(4,9,8,1,'n'); a.px(4,4,'k'); a.rect(5,14,6,1,'N'); });
  ICONS['grounds-boomerang-spell'] = paint16(function (a) { a.line(3,12,6,4,'v'); a.line(6,4,12,3,'v'); a.line(12,3,13,9,'v'); a.blob(13,10,1.8,1.8,'j'); a.px(13,10,'w'); a.px(2,13,'Y'); a.px(7,8,'Y'); });
  ICONS['grounds-coach-whistle'] = paint16(function (a) { a.blob(6,9,3.4,3,'g'); a.rect(8,7,6,3,'g'); a.px(6,9,'k'); a.line(3,8,1,3,'r'); a.blob(12,3,1.6,1.2,'G'); a.blob(14,5,1.4,1,'G'); a.px(13,2,'k'); });
  ICONS['lake-endless-skip'] = paint16(function (a) { a.rect(0,10,16,6,'b'); a.rect(0,10,16,1,'c'); a.blob(4,11,1.6,0.6,'w'); a.blob(9,11,1.2,0.5,'w'); a.blob(13,7,1.6,0.8,'S'); a.px(11,8,'c'); a.px(6,8,'c'); });
  ICONS['lake-rowboat-row'] = paint16(function (a) { a.rect(0,12,16,4,'b'); a.blob(4,11,3.6,1.6,'n'); a.blob(12,11,3.6,1.6,'n'); a.px(3,5,'r'); a.rect(3,3,1,1,'r'); a.px(12,5,'r'); a.rect(12,3,1,1,'r'); });
  ICONS['boathouse-oar-names'] = paint16(function (a) { a.rect(0,0,16,16,'N'); a.line(3,1,5,14,'E'); a.blob(5,13,1.2,2,'E'); a.line(8,1,8,14,'E'); a.blob(8,13,1.2,2,'E'); a.line(13,1,11,14,'E'); a.blob(11,13,1.2,2,'E'); a.rect(2,4,12,1,'n'); });
  ICONS['tide-crab'] = paint16(function (a) {
    a.rect(4, 0, 8, 1, 'k'); a.rect(5, 1, 6, 1, 'n'); a.rect(3, 2, 10, 1, 'k'); a.rect(4, 2, 8, 1, 'N'); a.px(9, 1, 'y');   // hat: crown and brim
    a.rect(4, 3, 8, 1, 'k');
    a.blob(8, 8, 5, 3.2, 'O'); a.rect(4, 7, 8, 1, 'i'); a.rect(5, 10, 6, 1, 'l');
    a.px(6, 5, 'k'); a.px(10, 5, 'k'); a.px(6, 4, 'w'); a.px(10, 4, 'w'); a.px(6, 6, 'O'); a.px(10, 6, 'O');            // eye stalks
    a.px(7, 8, 'k'); a.px(9, 8, 'k'); a.rect(7, 9, 3, 1, 'R');                                                       // face
    a.rect(0, 5, 3, 3, 'k'); a.rect(1, 5, 2, 2, 'r'); a.px(1, 7, 'k'); a.rect(13, 5, 3, 3, 'k'); a.rect(13, 5, 2, 2, 'r'); a.px(14, 7, 'k'); // claws
    a.line(2, 8, 4, 8, 'O'); a.line(14, 8, 12, 8, 'O'); a.line(3, 11, 5, 13, 'l'); a.line(13, 11, 11, 13, 'l'); a.line(5, 11, 6, 14, 'l'); a.line(11, 11, 10, 14, 'l');
    a.rect(0, 15, 16, 1, 'c'); a.px(3, 15, 'b'); a.px(8, 15, 'b'); a.px(12, 15, 'b');
  });
  ICONS['selkie-seal'] = paint16(function (a) {
    a.rect(0, 12, 16, 4, 'k'); a.rect(0, 13, 16, 3, 'S'); a.rect(0, 13, 16, 1, 's'); a.rect(2, 14, 4, 2, 'G'); a.px(12, 15, 'T');           // rock
    a.blob(8, 9, 6, 3.4, 'a'); a.rect(4, 8, 8, 1, 'c'); a.rect(5, 11, 8, 1, 'A');                                    // sleek body
    a.blob(11, 6, 2.8, 2.6, 'a'); a.rect(9, 4, 3, 1, 'c'); a.px(11, 5, 'k'); a.px(10, 5, 'k'); a.px(13, 7, 'k'); a.px(14, 6, 'k'); // head, eye, nose
    a.px(10, 8, 'w'); a.px(11, 8, 'w'); a.px(9, 7, 'w'); a.px(13, 8, 'w');                                            // whiskers
    a.rect(1, 9, 3, 1, 'k'); a.rect(0, 10, 3, 1, 'A'); a.px(0, 11, 'k'); a.px(2, 8, 'A');                           // tail flukes
    a.px(2, 3, 'c'); a.px(3, 2, 'c'); a.px(1, 5, 'b'); a.px(14, 2, 'y'); a.px(15, 1, 'Y');                           // spray and a sun spark
  });
  ICONS['ruin-wisp'] = paint16(function (a) {
    a.blob(8, 9, 4, 4.6, 'u'); a.line(8, 1, 8, 4, 'u'); a.px(7, 3, 'u'); a.px(9, 2, 'm'); a.px(8, 0, 'm'); a.px(7, 5, 'u'); a.px(9, 4, 'u');        // flame tongue
    a.blob(8, 10, 2.6, 3, 'm'); a.rect(7, 9, 1, 2, 'k'); a.rect(10, 9, 1, 2, 'k'); a.px(7, 9, 'k'); a.px(9, 12, 'k'); a.px(8, 12, 'k');         // eyes and a hum
    a.px(7, 8, 'e'); a.px(10, 8, 'e'); a.px(6, 11, 'h');
    a.px(2, 4, 'm'); a.px(13, 3, 'm'); a.px(1, 11, 'u'); a.px(14, 12, 'm'); a.px(3, 14, 'h'); a.px(12, 15, 'u'); a.px(14, 7, 'h');             // drifting motes
    a.rect(4, 15, 8, 1, 'T');
  });

  function svgSil(id) {   // single-colour silhouette for unseen creatures
    var g = ICONS[id] || ICONS.star, out = [], y, x;
    for (y = 0; y < g.length; y++) { var row = g[y] || ''; for (x = 0; x < 16;) { if (!PAL[row.charAt(x)]) { x++; continue; } var x0 = x; while (x < 16 && PAL[row.charAt(x)]) x++; out.push('<rect x="' + x0 + '" y="' + y + '" width="' + (x - x0) + '" height="1"/>'); } }
    return '<svg class="gwj-ico gwj-sil" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true" fill="#cdb788">' + out.join('') + '</svg>';
  }
  function svgIcon(id, cls) {
    var g = ICONS[id] || ICONS.star, out = [], y, x;
    for (y = 0; y < g.length; y++) {
      var row = g[y] || '';
      for (x = 0; x < 16;) {
        var ch = row.charAt(x), c = PAL[ch];
        if (!c) { x++; continue; }
        var x0 = x; while (x < 16 && row.charAt(x) === ch) x++;
        out.push('<rect x="' + x0 + '" y="' + y + '" width="' + (x - x0) + '" height="1" fill="' + c + '"/>');
      }
    }
    return '<svg class="' + (cls || 'gwj-ico') + '" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">' + out.join('') + '</svg>';
  }

  // ------------------------------------------------------------------ styles
  var CSS = [
    '.gwj-eggcard{display:flex;align-items:center;gap:8px;white-space:nowrap}',
    '#gwj-btn{pointer-events:auto;position:relative;width:34px;height:34px;padding:3px;margin:-2px 0;background:#2b2140;border:2px solid #e8b84a;border-radius:6px;cursor:pointer;box-shadow:0 2px 0 #1a1228,inset 0 0 0 1px #4a3a6e;display:inline-flex;align-items:center;justify-content:center;flex:none;touch-action:manipulation}',
    '#gwj-btn:hover{background:#3a2c60} #gwj-btn:active{transform:translateY(1px);box-shadow:0 1px 0 #1a1228}',
    '#gwj-btn:focus-visible{outline:2px solid #f7f1e3;outline-offset:2px}',
    '#gwj-btn .gwj-ico{width:26px;height:26px;image-rendering:pixelated}',
    '#gwj-btn .gwj-badge{position:absolute;top:-11px;right:-20px;background:#d6453d;color:#f7f1e3;font:bold 10px/1 Georgia,serif;padding:3px 4px 2px;border:2px solid #2b2140;border-radius:3px;box-shadow:0 0 0 1px #e8b84a;letter-spacing:.5px;display:none;animation:gwj-bob 1.4s ease-in-out infinite}',
    '#gwj-btn.gwj-has-new .gwj-badge{display:block}',
    '@keyframes gwj-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}',
    '#gwj-overlay{position:fixed;inset:0;z-index:2000;display:none;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(43,33,64,.55),rgba(20,14,34,.85));touch-action:none;-webkit-tap-highlight-color:transparent}',
    '#gwj-overlay.gwj-open{display:flex;animation:gwj-fade .18s ease-out}',
    '@keyframes gwj-fade{from{opacity:0}to{opacity:1}}',
    '.gwj-book{position:relative;box-sizing:border-box;width:min(980px,95vw);height:min(660px,90vh);padding:18px 18px 46px;background:#3a2a58;',
    '  background-image:repeating-linear-gradient(0deg,rgba(0,0,0,.07) 0 2px,transparent 2px 4px),repeating-linear-gradient(90deg,rgba(255,255,255,.03) 0 2px,transparent 2px 6px);',
    '  border:3px solid #1a1228;border-radius:6px;box-shadow:inset 0 0 0 3px #4a3a6e,inset 0 0 0 5px #e8b84a,inset 0 0 0 7px #2b2140,0 6px 0 #140e22,0 18px 40px rgba(0,0,0,.55);',
    '  font-family:Georgia,"Times New Roman",serif;color:#3b2a4a;animation:gwj-pop .22s ease-out;touch-action:pan-y}',
    '@keyframes gwj-pop{from{transform:translateY(10px) scale(.97)}to{transform:none}}',
    '.gwj-corner{position:absolute;width:14px;height:14px;background:#e8b84a;box-shadow:inset -3px -3px 0 #b07a2a,0 0 0 2px #1a1228}',
    '.gwj-corner.tl{top:-4px;left:-4px}.gwj-corner.tr{top:-4px;right:-4px}.gwj-corner.bl{bottom:-4px;left:-4px}.gwj-corner.br{bottom:-4px;right:-4px}',
    '.gwj-ribbon{position:absolute;top:-6px;right:22%;width:14px;height:calc(100% + 26px);background:linear-gradient(90deg,#7a3e8e,#a05cb4 45%,#6a2e7e);clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 9px),0 100%);z-index:0;pointer-events:none}',
    '.gwj-spread{position:relative;z-index:1;display:flex;height:100%;filter:drop-shadow(0 3px 0 #1a1228)}',
    '.gwj-page{position:relative;flex:1;min-width:0;box-sizing:border-box;display:flex;flex-direction:column;padding:22px 26px 14px;background:#f7f1e3;',
    '  background-image:radial-gradient(ellipse at 50% 45%,rgba(247,241,227,0) 55%,rgba(196,168,116,.35) 100%),repeating-linear-gradient(0deg,rgba(120,90,50,.035) 0 1px,transparent 1px 3px);',
    '  box-shadow:inset 0 0 0 2px #e4d4b0,inset 0 0 0 4px #f7f1e3,inset 0 0 0 5px #cdb788}',
    '.gwj-page.left{border-radius:4px 0 0 4px;background-color:#f4ecda}',
    '.gwj-page.left::after,.gwj-page.right::after{content:"";position:absolute;top:0;bottom:0;width:26px;pointer-events:none}',
    '.gwj-page.left::after{right:0;background:linear-gradient(90deg,rgba(90,60,40,0),rgba(90,60,40,.28))}',
    '.gwj-page.right{border-radius:0 4px 4px 0}',
    '.gwj-page.right::after{left:0;background:linear-gradient(90deg,rgba(90,60,40,.3),rgba(90,60,40,0))}',
    '.gwj-single .gwj-page{border-radius:4px}.gwj-single .gwj-page::after{display:none}',
    '.gwj-h{margin:0 0 4px;font-family:"Pixelify Sans","Silkscreen","Press Start 2P",Georgia,serif;font-size:19px;letter-spacing:1px;color:#4a3a6e;text-align:center;font-weight:bold}',
    '.gwj-rule{height:6px;margin:2px auto 10px;width:70%;background:linear-gradient(90deg,transparent,#b07a2a 20%,#e8b84a 50%,#b07a2a 80%,transparent);clip-path:polygon(0 50%,8% 0,92% 0,100% 50%,92% 100%,8% 100%);opacity:.9}',
    '.gwj-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#cdb788 transparent;padding-right:2px}',
    '.gwj-foot{text-align:center;font-size:11px;color:#8b7356;padding-top:6px;letter-spacing:2px}',
    '.gwj-entry{position:relative;display:flex;gap:12px;align-items:flex-start;padding:9px 6px 10px;border-bottom:2px dotted #d8c49c}',
    '.gwj-entry:last-child{border-bottom:0}',
    '.gwj-entry .gwj-frame{flex:none;width:48px;height:48px;box-sizing:border-box;padding:4px;background:#efe3c6;border:2px solid #b8a072;box-shadow:inset 0 0 0 2px #f7f1e3,2px 2px 0 #d8c49c}',
    '.gwj-entry .gwj-ico{width:36px;height:36px;display:block;image-rendering:pixelated}',
    '.gwj-entry.missing .gwj-frame{background:transparent;border:2px dashed #b8a072;box-shadow:none;display:flex;align-items:center;justify-content:center;color:#a88a5a;font:bold 24px Georgia,serif}',
    '.gwj-num{font-size:10px;color:#a08660;letter-spacing:1px}',
    '.gwj-title{font-weight:bold;font-size:15px;color:#6a2f2a;margin:1px 0 3px}',
    '.gwj-entry.missing .gwj-title{color:#8b7356;letter-spacing:3px}',
    '.gwj-text{font-size:13.5px;line-height:1.45;margin:0}',
    '.gwj-riddle{font-style:italic;color:#4a3a6e}',
    '.gwj-new{display:inline-block;margin-left:6px;vertical-align:2px;background:#d6453d;color:#f7f1e3;font:bold 9px/1 Georgia,serif;padding:3px 4px 2px;border-radius:2px;letter-spacing:.5px;font-style:normal}',
    '.gwj-intro{text-align:center}',
    '.gwj-sub{font-style:italic;font-size:13px;color:#7a6650;margin:0 0 12px}',
    '.gwj-prog{font-size:16px;color:#3b2a4a;margin:6px 0 6px} .gwj-prog b{color:#6a2f2a;font-size:20px}',
    '.gwj-bar{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:2px;width:86%;margin:0 auto 14px;padding:3px;background:#2b2140;border:2px solid #b07a2a}',
    '.gwj-bar i{height:10px;background:#4a3a6e}.gwj-bar i.on{background:#e8b84a;box-shadow:inset 0 -3px 0 #b07a2a,inset 0 2px 0 #fff0b0}',
    '.gwj-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;width:min(100%,340px);margin:0 auto 10px}',
    '.gwj-grid.gwj-egrid{grid-template-columns:repeat(7,1fr);width:min(100%,360px);gap:5px;margin-bottom:6px}',
    '.gwj-bgrid{grid-template-columns:repeat(5,1fr);width:min(100%,290px)}',
    '.gwj-slot .gwj-sil{opacity:.75}',
    '.gwj-entry.beast .gwj-frame{position:relative;border-style:dashed}.gwj-entry.beast .gwj-sil{opacity:.6}',
    '.gwj-q{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#7a5f3c;font:bold 22px Georgia,serif;text-shadow:0 0 3px #f7f1e3,0 0 2px #f7f1e3}',
    '.gwj-hint{font-style:italic;color:#6b5844}',
    '.gwj-bline{margin:0 0 8px}.gwj-link{background:none;border:0;padding:2px 6px;font:inherit;font-size:13.5px;color:#4a3a6e;cursor:pointer;display:inline-flex;align-items:center;gap:6px;border-bottom:2px dotted #b8a072}.gwj-link:hover{color:#6a2f2a}.gwj-link b{color:#6a2f2a}.gwj-link .gwj-ico{width:20px;height:20px}',
    '.gwj-laurel{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 auto 8px;padding:5px 12px;width:max-content;background:#2b2140;color:#e8b84a;border:2px solid #e8b84a;box-shadow:0 0 0 2px #2b2140,0 0 14px rgba(232,184,74,.7);font:bold 14px Georgia,serif;letter-spacing:1px;animation:gwj-glow 2s ease-in-out infinite}.gwj-laurel .gwj-ico{width:22px;height:22px}',
    '@keyframes gwj-glow{0%,100%{box-shadow:0 0 0 2px #2b2140,0 0 8px rgba(232,184,74,.5)}50%{box-shadow:0 0 0 2px #2b2140,0 0 18px rgba(232,184,74,.95)}}',
    '.gwj-bdone .gwj-bar{border-color:#e8b84a}.gwj-ribbon2{margin:12px auto 0;color:#b07a2a;font-weight:bold;letter-spacing:1px}',
    '.gwj-slot{aspect-ratio:1;display:flex;align-items:center;justify-content:center;border:2px solid #b8a072;background:#efe3c6;cursor:pointer;padding:0;font:bold 18px Georgia,serif;color:#b8a072;box-shadow:inset 0 0 0 2px #f7f1e3}',
    '.gwj-slot.missing{border-style:dashed;background:transparent;box-shadow:none}',
    '.gwj-slot:hover{border-color:#6a2f2a}.gwj-slot .gwj-ico{width:70%;height:70%;image-rendering:pixelated}',
    '.gwj-note{font-size:12.5px;line-height:1.5;color:#6b5844;margin:0 8px}',
    '.gwj-seal{width:84px;height:84px;margin:18px auto 10px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#c94a4a,#8e2430 70%);box-shadow:0 0 0 4px #6e1c26,3px 4px 0 4px rgba(90,40,30,.3);display:flex;align-items:center;justify-content:center;color:#f2c6b8;font:bold 30px Georgia,serif}',
    '.gwj-center{min-height:100%;display:flex;flex-direction:column;justify-content:center}',
    '.gwj-done .gwj-ico{width:88px;height:88px;margin:12px auto 4px;display:block;image-rendering:pixelated;animation:gwj-bob 1.6s ease-in-out infinite}',
    '.gwj-mini{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:14px auto 0;max-width:360px}.gwj-mini .gwj-ico{width:32px;height:32px;animation:none;margin:0}',
    '.gwj-nav{position:absolute;left:0;right:0;bottom:8px;display:flex;justify-content:center;align-items:center;gap:14px;z-index:2;color:#e8b84a;font-size:13px;letter-spacing:1px}',
    '.gwj-nav button,.gwj-x{pointer-events:auto;font-family:Georgia,serif;cursor:pointer;touch-action:manipulation}',
    '.gwj-nav button{min-width:40px;height:30px;background:#2b2140;color:#e8b84a;border:2px solid #e8b84a;border-radius:5px;font-size:15px;box-shadow:0 2px 0 #140e22}',
    '.gwj-nav button:disabled{opacity:.35;cursor:default}',
    '.gwj-x{position:absolute;z-index:3;top:-16px;right:-16px;width:38px;height:38px;border-radius:50%;background:#2b2140;color:#e8b84a;border:3px solid #e8b84a;font-size:18px;line-height:1;box-shadow:0 3px 0 #140e22;display:flex;align-items:center;justify-content:center;padding:0}',
    '.gwj-x:hover,.gwj-nav button:not(:disabled):hover{background:#4a3a6e}',
    '.gwj-x:focus-visible,.gwj-nav button:focus-visible,.gwj-slot:focus-visible{outline:2px solid #f7f1e3;outline-offset:2px}',
    '.gwj-turn-n{animation:gwj-tn .22s ease-out}.gwj-turn-p{animation:gwj-tp .22s ease-out}',
    '@keyframes gwj-tn{from{opacity:.2;transform:translateX(14px)}to{opacity:1;transform:none}}',
    '@keyframes gwj-tp{from{opacity:.2;transform:translateX(-14px)}to{opacity:1;transform:none}}',
    '.gwj-single .gwj-book,.gwj-book.gwj-single{width:min(440px,94vw);height:min(780px,88vh);height:min(780px,88dvh);padding:12px 12px 46px}',
    '.gwj-book.gwj-single .gwj-ribbon{right:auto;left:30px}',
    '.gwj-book.gwj-single .gwj-x{top:-12px;right:-8px}',
    '.gwj-book.gwj-single .gwj-page{padding:18px 16px 10px}',
    '@media (min-width:720px) and (min-height:600px){.gwj-entry{padding:12px 8px 13px;gap:14px}.gwj-entry .gwj-frame{width:58px;height:58px;padding:5px}.gwj-entry .gwj-ico{width:44px;height:44px}',
    '  .gwj-entry.missing .gwj-frame{font-size:28px}.gwj-title{font-size:16.5px}.gwj-text{font-size:15px}.gwj-h{font-size:21px}}',
    '@media (max-height:520px){.gwj-book{height:94vh;padding-bottom:40px}.gwj-page{padding:12px 16px 6px}.gwj-h{font-size:15px}.gwj-rule{margin-bottom:4px}',
    '  .gwj-entry{padding:5px 4px 6px;gap:8px}.gwj-entry .gwj-frame{width:38px;height:38px;padding:3px}.gwj-entry .gwj-ico{width:28px;height:28px}',
    '  .gwj-text{font-size:12px}.gwj-title{font-size:13px}.gwj-grid{gap:4px;width:min(100%,190px)}.gwj-seal{width:56px;height:56px;margin:8px auto}',
    '  .gwj-x{top:-6px;right:-6px;width:32px;height:32px}.gwj-nav{bottom:5px}}',
    '#gwj-shelf{pointer-events:auto;display:inline-flex;align-items:flex-end;gap:2px;padding:2px 3px 0;margin:-2px 4px -2px 0;border-bottom:3px solid #6e4828;vertical-align:middle;position:relative}',
    '#gwj-shelf:after{content:"";position:absolute;left:-2px;right:-2px;bottom:-6px;height:3px;background:#3a2414;border-radius:0 0 2px 2px}',
    '.gwj-spine{position:relative;width:15px;height:34px;padding:0;border:0;border-radius:2px 2px 0 0;background:var(--sc);cursor:pointer;box-shadow:inset -3px 0 0 rgba(0,0,0,.25),inset 2px 0 0 rgba(255,255,255,.15)}',
    '@media (max-width:430px){.gwj-spine{width:12px}#gwj-shelf{gap:1px}}',
    '.gwj-spine:nth-child(2n){height:31px} .gwj-spine:nth-child(3n){height:36px}',
    '.gwj-spine i{position:absolute;left:2px;right:3px;top:6px;height:2px;background:var(--sb);box-shadow:0 14px 0 var(--sb)}',
    '.gwj-spine:hover,.gwj-spine.gwj-cur{transform:translateY(-3px)} .gwj-spine:focus-visible{outline:2px solid #f7f1e3;outline-offset:1px}',
    '.gwj-spine.gwj-full:before{content:"";position:absolute;left:4px;top:15px;width:6px;height:6px;border-radius:50%;background:#e8b84a;box-shadow:0 0 0 1px #2b2140}',
    '.gwj-spine .gwj-dot{display:none;position:absolute;top:-6px;right:-4px;width:9px;height:9px;border-radius:50%;background:#d6453d;border:2px solid #2b2140}',
    '.gwj-spine.gwj-has-new .gwj-dot{display:block;animation:gwjpulse 1.4s ease-in-out infinite}',
    '@keyframes gwjpulse{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}',
    '.gwj-step{margin:8px 2px 10px;padding:8px 10px;border:1px dashed #b08a4a;border-radius:6px;background:rgba(232,184,74,.1);text-align:left}',
    '.gwj-step-t{font:bold 12px Georgia,serif;color:#8e2430;letter-spacing:.5px;margin-bottom:3px}',
    '.gwj-step .gwj-text{margin:0 0 4px}',
    '.gwj-librow{display:flex;align-items:center;gap:8px;width:100%;margin:5px 0;padding:6px 8px;border:1px solid #c9bfae;border-radius:6px;background:rgba(255,255,255,.35);cursor:pointer;font:14px Georgia,serif;color:#2b2140;text-align:left}',
    '.gwj-librow:hover{background:rgba(232,184,74,.2)} .gwj-libspine{width:10px;height:26px;border-radius:2px;border-top:3px solid;border-bottom:3px solid;flex:none}',
    '.gwj-libt{flex:1} .gwj-libn{font-weight:bold;color:#8e2430}',
    '@media (prefers-reduced-motion:reduce){#gwj-btn .gwj-badge,.gwj-done .gwj-ico,.gwj-laurel,.gwj-book,#gwj-overlay.gwj-open,.gwj-turn-n,.gwj-turn-p{animation:none}}',
    '@media (max-width:420px){.gwj-eglabel{display:none}}',
    '@media (max-width:600px){#gwj-btn{width:30px;height:30px;padding:2px}#gwj-btn .gwj-ico{width:22px;height:22px}.gwj-eggcard{gap:6px}}',
    '.gwj-page.gwj-dense .gwj-entry{padding:6px 6px 7px}.gwj-page.gwj-dense .gwj-text{font-size:13.5px;line-height:1.38}.gwj-page.gwj-dense .gwj-title{font-size:15px;margin-bottom:1px}',
    '.gwj-page.gwj-dense .gwj-entry .gwj-frame{width:48px;height:48px;padding:4px}.gwj-page.gwj-dense .gwj-entry .gwj-ico{width:36px;height:36px}',
    '.gwj-reset{margin:10px auto 2px;text-align:center}.gwj-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:6px}',
    '.gwj-btn{font:inherit;font-size:13px;padding:5px 10px;background:#efe3c6;color:#4a3a6e;border:2px solid #b8a072;border-radius:4px;cursor:pointer;box-shadow:0 2px 0 #d8c49c;touch-action:manipulation}',
    '.gwj-btn.small{font-size:12px;padding:3px 8px;opacity:.85}.gwj-btn:hover{border-color:#6a2f2a;color:#6a2f2a}',
    '.gwj-btn.danger{background:#8e2430;color:#f7f1e3;border-color:#6e1c26;box-shadow:0 2px 0 #4a1219}.gwj-btn.danger:hover{background:#a8303c;color:#fff}',
    '.gwj-btn.gold{background:#2b2140;color:#e8b84a;border-color:#e8b84a;box-shadow:0 2px 0 #140e22}.gwj-btn.gold:hover{background:#4a3a6e;color:#fff0b0}',
    '.gwj-btn:focus-visible{outline:2px solid #4a3a6e;outline-offset:2px}',
    '.gwj-asking{border:2px dashed #b07a2a;padding:8px 10px;background:rgba(232,184,74,.12);border-radius:4px}.gwj-askq{margin:0 0 2px;font-weight:bold;color:#6a2f2a;font-size:15px}',
    '.gwj-keeper .gwj-ico{width:64px;height:64px;margin:6px auto;display:block;image-rendering:pixelated;animation:gwj-bob 1.8s ease-in-out infinite}.gwj-goldh{color:#b07a2a;text-shadow:0 0 8px rgba(232,184,74,.7)}',
    '.gwj-gold{color:#b07a2a!important;font-weight:bold}.gwj-cert{margin:8px 6px;padding:12px 10px;border:3px double #b07a2a;background:linear-gradient(#fbf3d6,#f2e4b0);box-shadow:0 0 14px rgba(232,184,74,.55)}',
    '.gwj-cert-t{font:bold 15px Georgia,serif;color:#6a2f2a;letter-spacing:1px;margin-bottom:6px}.gwj-cert-line{height:2px;width:60%;margin:14px auto 2px;background:#8b7356}',
    'body.gw-journal-open #info{display:none!important}'
  ].join('\n');

  // ------------------------------------------------------------------ state
  var S = { installed: false, eggs: [], opts: {}, found: {}, seen: {}, fresh: {}, sighted: {}, page: 0, confirm: null, open: false, btn: null, ov: null, book: null, lastFocus: null, bookId: 'griffinwood', pages: {} };

  // ------------------------------------------------------------------ v42: the Journal Library (one book per region, and the Bestiary)
  var BOOKS = [
    { id: 'griffinwood', t: 'Griffinwood', sub: 'The village, the castle, the Academy,<br>and everything behind their doors', col: '#5a3a8a', band: '#e8b84a' },
    { id: 'isles', t: 'The Isles', sub: 'Brinehaven, Rimeveil, Saltfang<br>and the Cay', col: '#2f7a6a', band: '#c9f3e2' },
    { id: 'quay', t: 'The Quay and the Old Wood', sub: 'The Quay, Bag-Ending, the Old Wood,<br>the sunken garden and Applecross Hill', col: '#3f7a3a', band: '#e8d48a' },
    { id: 'west', t: 'The West Road', sub: 'Thistledown Way, the Flats<br>and the Rumbleback Mesas', col: '#b0602a', band: '#f2d89a' },
    { id: 'velmarrow', t: 'Velmarrow', sub: 'The city where it always rains,<br>on purpose', col: '#2f5aa0', band: '#a8dcf4' },
    { id: 'north', t: 'The Road North', sub: 'From Mossback Rise to the top<br>of the mountain', col: '#4a5466', band: '#e0bc54' },
    { id: 'under', t: 'Underneath', sub: 'The tunnels under Griffinwood,<br>and who dug them', col: '#6a4a2e', band: '#e0b85a' },
    { id: 'east', t: 'The Sunrise Isles', sub: 'East, over the sea, to wherever<br>the griffin goes home', col: '#b8506a', band: '#ffd884' },
    { id: 'march', t: 'Embermarch', sub: 'Far away over the sea,<br>on the back of a friend', col: '#c8882a', band: '#fff0b4' },
    { id: 'beasts', t: 'The Bestiary', sub: '', col: '#7a4a2a', band: '#e6d6b4' }
  ];
  var BBYID = {}; BOOKS.forEach(function (b) { BBYID[b.id] = b; });
  function pre(r, list) { for (var i = 0; i < list.length; i++) if (r === list[i] || r.indexOf(list[i] + '-') === 0) return true; return false; }
  function regionOf(e) {
    if (!e) return 'griffinwood';
    if (e.isle) return 'isles';
    var r = e.room; if (!r) return 'griffinwood';
    if (r === 'sunken') return e.id.indexOf('garden-') === 0 ? 'quay' : 'velmarrow';   // the sunken garden (Old Wood) and the Sunken Ward share a key
    if (r === 'north') return 'quay';                                                        // 'north' is the Quay; 'north-...' rooms are Mossback Rise
    if (pre(r, ['rimeveil', 'rim', 'pirate', 'cay', 'hulk', 'dive', 'isle']) || r === 'lighthouse' || r === 'cottage-nan' || r === 'cottage-boat') return 'isles';
    if (r === 'home-parlor' || r === 'home-bedroom' || r === 'home-lookout') return 'quay';      // v56: Bag-Ending
    if (pre(r, ['quay', 'forest', 'hill', 'mill', 'garden'])) return 'quay';
    if (pre(r, ['road', 'flats', 'mesa', 'fort', 'dustspur', 'kettle'])) return 'west';
    if (pre(r, ['canal', 'oldq', 'heights', 'crown', 'velmarrow', 'sunken'])) return 'velmarrow';
    if (pre(r, ['mossback', 'north', 'bellmeadow', 'bell', 'corkscrew', 'cork', 'gatehall', 'hold', 'deeps', 'star'])) return 'north';
    if (pre(r, ['embermarch', 'march', 'smudge', 'lanternfall', 'lantern', 'highpools', 'longtable', 'tallgarden', 'big'])) return 'march';
    if (pre(r, ['emberdown', 'ember', 'windsteps', 'wind', 'highsteps', 'high', 'aerie'])) return 'east';
    if (pre(r, ['crossways', 'under', 'glowcap', 'glow', 'oldstreets', 'old', 'founders', 'found', 'milllane'])) return 'under';
    return 'griffinwood';
  }
  function bookEggs(id) { var out = []; S.eggs.forEach(function (e, idx) { if (regionOf(e) === id) out.push(idx); }); return out; }
  function rumourRegion(r) { return r.id.indexOf('velmarrow') === 0 ? 'velmarrow' : r.id.indexOf('under') === 0 ? 'under' : r.id.indexOf('east') === 0 ? 'east' : r.id.indexOf('march') === 0 ? 'march' : 'north'; }

  function safe(fn) { try { return fn(); } catch (e) { if (window.console) console.warn('[GW.Journal]', e); return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function loadSet(key) { try { var a = JSON.parse(localStorage.getItem(key) || 'null'); return Array.isArray(a) ? a : null; } catch (e) { return null; } }
  function saveSighted() { try { localStorage.setItem(SIGHT_KEY, JSON.stringify(Object.keys(S.sighted))); } catch (e) {} }
  function loadSighted() { var a = loadSet(SIGHT_KEY) || []; S.sighted = {}; a.forEach(function (id) { if (CBYID[id]) S.sighted[id] = true; }); }
  function saveSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify(Object.keys(S.seen))); } catch (e) {} }
  function sfx(n) { try { if (GW.Audio && typeof GW.Audio.sfx === 'function') GW.Audio.sfx(n); } catch (e) {} }
  function isSingle() { return (window.innerWidth || 1024) < 720; }

  function mergeEggs(list) {
    var out = [], have = {};
    (list || []).forEach(function (e) { if (e && e.id && !have[e.id]) { have[e.id] = 1; out.push(e); } });
    FALLBACK.forEach(function (e) { if (!have[e.id]) { have[e.id] = 1; out.push(e); } });
    var outdoor = out.filter(function (e) { return !e.room; }), indoor = out.filter(function (e) { return !!e.room; });
    return outdoor.concat(indoor);
  }
  function readFound() {
    var f = {}, isF = S.opts.isFound, stored = null;
    if (typeof isF !== 'function') stored = loadSet(EGG_KEY) || [];
    S.eggs.forEach(function (e) {
      var v = false;
      if (typeof isF === 'function') { try { v = !!isF(e.id); } catch (err) { v = false; } } else v = stored.indexOf(e.id) >= 0;
      if (v) f[e.id] = true;
    });
    S.found = f;
  }
  // Keeper of Griffinwood: earned once (festival.js writes the key); no reset here ever clears or hides it.
  function keeper() { try { var v = JSON.parse(localStorage.getItem(KEEPER_KEY) || 'null'); return !!(v && v.earned); } catch (e) { return false; } }
  function resetHTML(kind) {
    var eggs = kind === 'eggs', label = eggs ? 'Reset Easter eggs' : 'Reset Bestiary', keep = '<b>Your Keeper of Griffinwood title is kept.</b>';
    if (S.confirm === kind) {
      return '<div class="gwj-reset gwj-asking" role="alertdialog" aria-label="Confirm ' + esc(label) + '"><p class="gwj-askq">Are you sure?</p>' +
        '<p class="gwj-note">' + (eggs ? 'Every Easter egg you found is forgotten and the sparkles return to the map.' : 'Every creature goes back to a silhouette.') + ' ' + keep + '</p>' +
        '<div class="gwj-row"><button type="button" class="gwj-btn danger" data-do="' + (eggs ? 'reset-eggs' : 'reset-beasts') + '">Yes, ' + (eggs ? 'reset eggs' : 'reset Bestiary') + '</button>' +
        '<button type="button" class="gwj-btn" data-do="cancel">Keep them</button></div></div>';
    }
    return '<div class="gwj-reset"><button type="button" class="gwj-btn small" data-do="ask-' + kind + '">' + label + '</button></div>';
  }
  function doReset(kind) {
    if (kind === 'eggs') {
      try { localStorage.removeItem(EGG_KEY); } catch (e) {}
      S.eggs.forEach(function (e) { delete S.seen[e.id]; delete S.fresh[e.id]; }); saveSeen();
      if (typeof S.opts.onResetEggs === 'function') safe(function () { S.opts.onResetEggs(); });
      readFound();
    } else {
      try { localStorage.removeItem(SIGHT_KEY); } catch (e) {}
      CREATURES.forEach(function (c) { delete S.seen[c.id]; delete S.fresh[c.id]; }); S.sighted = {}; saveSeen();
      if (typeof S.opts.onResetBestiary === 'function') safe(function () { S.opts.onResetBestiary(); });
    }
    S.confirm = null; updateBadge(); sfx('close'); render(0);
  }
  function count() { var n = 0; for (var k in S.found) if (S.found[k]) n++; return n; }
  function ccount() { var n = 0; for (var k in S.sighted) if (S.sighted[k]) n++; return n; }
  function newCount() { var n = 0, k; for (k in S.found) if (S.found[k] && !S.seen[k]) n++; for (k in S.sighted) if (S.sighted[k] && !S.seen[k]) n++; return n; }

  // Pages: intro, entry pages (outdoor then indoor, 4 per page), finale
  function buildPages() {
    var id = S.bookId, pages = [], i, n = 1, roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    if (id === 'beasts') {
      pages.push({ kind: 'bcover' });
      GROUPS.forEach(function (gr) { pages.push({ kind: 'beasts', title: gr[1], ids: CREATURES.filter(function (c) { return c.g === gr[0]; }).map(function (c) { return c.id; }) }); });
      return pages;
    }
    pages.push({ kind: 'rcover' });
    var all = bookEggs(id), outdoor = all.filter(function (x) { return !S.eggs[x].room || regionOutdoor(S.eggs[x]); }), indoor = all.filter(function (x) { return outdoor.indexOf(x) < 0; });
    for (i = 0; i < outdoor.length; i += PER_PAGE) pages.push({ kind: 'entries', title: 'Out and About' + (outdoor.length > PER_PAGE ? ' \u00b7 ' + roman[(n++ - 1) % 12] : ''), idx: outdoor.slice(i, i + PER_PAGE) });
    var IP = indoor.length > 8 ? 5 : PER_PAGE;
    for (i = 0, n = 1; i < indoor.length; i += IP) pages.push({ kind: 'entries', title: 'Behind Closed Doors' + (indoor.length > IP ? ' \u00b7 ' + roman[(n++ - 1) % 12] : ''), idx: indoor.slice(i, i + IP) });
    if (RUMOURS.some(function (r) { return rumourRegion(r) === id; })) pages.push({ kind: 'rumours' });
    if (id === 'velmarrow' && GW.Mystery && GW.Mystery.list) pages.push({ kind: 'mystery' });
    if (id === 'north' && GW.StarMystery && GW.StarMystery.list) pages.push({ kind: 'star' });
    if (id === 'under' && GW.DigMystery && GW.DigMystery.list) pages.push({ kind: 'dig' });
    if (id === 'east' && GW.EastMystery) pages.push({ kind: 'east' });
    if (id === 'march' && GW.March) pages.push({ kind: 'march' });
    if (id === 'griffinwood') { pages.push({ kind: 'library' }); pages.push({ kind: 'finale' }); if (keeper()) pages.push({ kind: 'keeper' }); }
    return pages;
  }
  // a map's own eggs count as "out and about" (room = the map's key), the rest are rooms
  var OUTDOOR_ROOMS = { visiting: 1, rimeveil: 1, pirate: 1, cay: 1, north: 1, forest: 1, hill: 1, sunken: 1, road: 1, flats: 1, mesa: 1, canal: 1, oldq: 1, heights: 1, crown: 1, mossback: 1, bellmeadow: 1, corkscrew: 1, gatehall: 1, deeps: 1, star: 1, crossways: 1, glowcap: 1, oldstreets: 1, founders: 1, milllane: 1, emberdown: 1, windsteps: 1, highsteps: 1, aerie: 1, embermarch: 1, smudge: 1, lanternfall: 1, highpools: 1, longtable: 1, tallgarden: 1, sky: 1, village: 1, courtyard: 1, 'practice-grounds': 1, 'student-lake': 1 };
  function regionOutdoor(e) { return !!OUTDOOR_ROOMS[e.room]; }
  function pageOfEgg(idx) { var p = buildPages(); for (var i = 0; i < p.length; i++) if (p[i].idx && p[i].idx.indexOf(idx) >= 0) return i; return 0; }
  function pageOfBeast(id) { var p = buildPages(); for (var i = 0; i < p.length; i++) if (p[i].ids && p[i].ids.indexOf(id) >= 0) return i; return 0; }
  function pageOfKind(k) { var p = buildPages(); for (var i = 0; i < p.length; i++) if (p[i].kind === k) return i; return 0; }

  // ------------------------------------------------------------------ page renderers
  function entryHTML(idx) {
    var e = S.eggs[idx], d = DATA[e.id] || {}, found = !!S.found[e.id], num = 'No. ' + (idx + 1);
    if (found) {
      return '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon(ICONS[e.id] ? e.id : 'star') + '</div><div>' +
        '<div class="gwj-num">' + num + '</div><div class="gwj-title">' + esc(d.t || e.title || e.id) +
        (S.fresh[e.id] ? '<span class="gwj-new">new!</span>' : '') + '</div><p class="gwj-text">' + esc(e.label || '') + '</p></div></div>';
    }
    var r = d.r || ['A secret no one has rhymed yet.', 'Keep your eyes open and click what seems odd.'];
    return '<div class="gwj-entry missing"><div class="gwj-frame">?</div><div><div class="gwj-num">' + num + '</div>' +
      '<div class="gwj-title">???</div><p class="gwj-text gwj-riddle">' + esc(r[0]) + '<br>' + esc(r[1] || '') + '</p></div></div>';
  }
  function introHTML() {
    var n = count(), N = S.eggs.length, bar = '', grid = '';
    for (var i = 0; i < N; i++) bar += '<i' + (i < n ? ' class="on"' : '') + '></i>';
    S.eggs.forEach(function (e, idx) {
      var f = !!S.found[e.id], d = DATA[e.id] || {};
      grid += '<button class="gwj-slot' + (f ? '' : ' missing') + '" data-goto="' + idx + '" title="' + esc(f ? (d.t || e.id) : 'Not yet found') + '" aria-label="' +
        esc((f ? (d.t || e.id) : 'Unknown curiosity') + ', entry ' + (idx + 1)) + '">' + (f ? svgIcon(ICONS[e.id] ? e.id : 'star') : '?') + '</button>';
    });
    return '<div class="gwj-intro"><h2 class="gwj-h">The Curiosity Journal</h2><div class="gwj-rule"></div>' +
      '<p class="gwj-sub">Odd things noticed in Griffinwood,<br>kept by a curious traveller</p>' +
      '<div class="gwj-prog"><b>' + n + '</b> of ' + N + ' found</div><div class="gwj-bar" style="--n:' + N + '">' + bar + '</div>' +
      '<div class="gwj-grid gwj-egrid">' + grid + '</div>' +
      '<p class="gwj-bline"><button type="button" class="gwj-link" data-page="bcover">' + svgIcon('paw') + ' Bestiary: <b>' + ccount() + '</b> of ' + CREATURES.length + ' creatures</button></p>' +
      (keeper() ? '<p class="gwj-bline"><button type="button" class="gwj-link gwj-gold" data-page="keeper">' + svgIcon('star') + ' Keeper of Griffinwood</button></p>' : '') + resetHTML('eggs') +
      '<p class="gwj-note" style="margin-top:10px">Each blank line holds a riddle. Some secrets hide in plain sight, some wait for the right hour, and a few sit behind closed doors. Click anything that looks odd.</p></div>';
  }
  function rprog(id) { var L = bookEggs(id), n = 0; L.forEach(function (x) { if (S.found[S.eggs[x].id]) n++; }); return { n: n, N: L.length }; }
  function nextStep(id) {
    var c, L;
    if (id === 'velmarrow') { try { L = GW.Mystery.list(); c = L.filter(function (x) { return !x.found && x.open; })[0]; } catch (e) { c = null; } if (c) return { kind: 'clue', t: 'The Velmarrow Mystery', h: c.h }; }
    if (id === 'north') {
      try { L = GW.StarMystery.list(); c = L.filter(function (x) { return !x.found && x.open; })[0]; } catch (e) { c = null; }
      if (c) return { kind: 'clue', t: 'The Falling Star', h: c.h };
      if (GW.StarHome && GW.StarHome.allClues && GW.StarHome.allClues() && !(GW.StarHome.done && GW.StarHome.done())) return { kind: 'clue', t: 'The Falling Star', h: 'Every clue is found. Climb to the Star Chamber on a clear night, and wake it gently.' };
    }
    if (id === 'under') { try { L = GW.DigMystery.list(); c = L.filter(function (x) { return !x.found && x.open; })[0]; } catch (e) { c = null; } if (c) return { kind: 'clue', t: 'Who Dug the Tunnels?', h: c.h }; }
    if (id === 'east') { if (!(GW.East && GW.East.has('sailed'))) return { kind: 'clue', t: 'Something Gold', h: 'Something gold is lying on the east dock, and there is a small boat beside it.' }; try { L = GW.EastMystery.list(); c = L.filter(function (x) { return !x.found && x.open; })[0]; } catch (e) { c = null; } if (c) return { kind: 'clue', t: 'Why Only One?', h: c.h }; }
    if (id === 'march' && GW.March) { var MS = GW.March.STORY.filter(function (q) { return !GW.March.has(q.k); })[0]; if (MS) return { kind: 'clue', t: 'The Story So Far', h: MS.k === 'awake' && !(GW.East && GW.East.has('door')) ? 'Smudge is asleep on his roof. They say that somewhere in the east there is a dragons\u2019 hoard. Perhaps opening it will make a noise.' : MS.h }; }
    var miss = bookEggs(id).filter(function (x) { return !S.found[S.eggs[x].id]; })[0];
    if (miss != null) { var d = DATA[S.eggs[miss].id] || {}, r = d.r || ['A secret no one has rhymed yet.', 'Keep your eyes open.']; return { kind: 'egg', idx: miss, h: r[0] + ' ' + (r[1] || '') }; }
    return { kind: 'done' };
  }
  function nextHTML(id) {
    var x = nextStep(id);
    if (x.kind === 'done') return '<div class="gwj-step"><div class="gwj-step-t">\u2605 Everything here is found</div><p class="gwj-text">The region thanks you.</p></div>';
    if (x.kind === 'clue') return '<div class="gwj-step"><div class="gwj-step-t">Next step \u00b7 ' + esc(x.t) + '</div><p class="gwj-text gwj-riddle">' + esc(x.h) + '</p></div>';
    return '<div class="gwj-step"><div class="gwj-step-t">Next step</div><p class="gwj-text gwj-riddle">' + esc(x.h) + '</p><button type="button" class="gwj-link" data-goto="' + x.idx + '">Turn to it \u25b8</button></div>';
  }
  function rcoverHTML() {
    var id = S.bookId, B = BBYID[id] || BOOKS[0], pr = rprog(id), bar = '', grid = '', done = pr.n >= pr.N && pr.N > 0;
    for (var i = 0; i < pr.N; i++) bar += '<i' + (i < pr.n ? ' class="on"' : '') + '></i>';
    bookEggs(id).forEach(function (idx) {
      var e = S.eggs[idx], f = !!S.found[e.id], d = DATA[e.id] || {};
      grid += '<button class="gwj-slot' + (f ? '' : ' missing') + '" data-goto="' + idx + '" title="' + esc(f ? (d.t || e.id) : 'Not yet found') + '" aria-label="' + esc((f ? (d.t || e.id) : 'Unknown curiosity') + ', entry ' + (idx + 1)) + '">' + (f ? svgIcon(ICONS[e.id] ? e.id : 'star') : '?') + '</button>';
    });
    return '<div class="gwj-intro' + (done ? ' gwj-bdone' : '') + '"><h2 class="gwj-h">' + esc(B.t) + '</h2><div class="gwj-rule"></div><p class="gwj-sub">' + B.sub + '</p>' +
      (done ? '<div class="gwj-laurel">' + svgIcon('star') + '<span>Every secret here found!</span>' + svgIcon('star') + '</div>' : '') +
      '<div class="gwj-prog"><b>' + pr.n + '</b> of ' + pr.N + ' found here</div><div class="gwj-bar" style="--n:' + Math.max(1, pr.N) + '">' + bar + '</div>' +
      nextHTML(id) + '<div class="gwj-grid gwj-egrid">' + grid + '</div>' +
      (id === 'griffinwood' ? '<p class="gwj-bline"><button type="button" class="gwj-link" data-page="library">' + svgIcon('book') + ' The Library: <b>' + count() + '</b> of ' + S.eggs.length + ' in all</button></p>' : '') + '</div>';
  }
  function libraryHTML() {
    var rows = BOOKS.map(function (B) {
      var p = B.id === 'beasts' ? { n: ccount(), N: CREATURES.length } : rprog(B.id);
      return '<button type="button" class="gwj-librow" data-book="' + B.id + '"><span class="gwj-libspine" style="background:' + B.col + ';border-color:' + B.band + '"></span><span class="gwj-libt">' + esc(B.t) + '</span><span class="gwj-libn">' + p.n + ' / ' + p.N + '</span></button>';
    }).join('');
    return '<div class="gwj-intro"><h2 class="gwj-h">The Library</h2><div class="gwj-rule"></div><p class="gwj-sub">Every book on the shelf,<br>and how far along each one is</p>' +
      '<div class="gwj-prog"><b>' + count() + '</b> of ' + S.eggs.length + ' curiosities in all</div>' + rows +
      (keeper() ? '<p class="gwj-bline"><button type="button" class="gwj-link gwj-gold" data-page="keeper">' + svgIcon('star') + ' Keeper of Griffinwood</button></p>' : '') + resetHTML('eggs') +
      '<p class="gwj-note" style="margin-top:10px">Each blank line holds a riddle. Some secrets hide in plain sight, some wait for the right hour, and a few sit behind closed doors. Click anything that looks odd.</p></div>';
  }
  function finaleHTML() {
    var n = count(), N = S.eggs.length;
    if (n >= N && N > 0) {
      var mini = S.eggs.map(function (e) { return svgIcon(ICONS[e.id] ? e.id : 'star'); }).join('');
      return '<div class="gwj-intro gwj-done gwj-center"><h2 class="gwj-h">Every Secret Found!</h2><div class="gwj-rule"></div>' + svgIcon('star') +
        '<p class="gwj-text" style="margin:8px 6px">All ' + N + ' curiosities of Griffinwood are written in this book. The villagers whisper that a traveller with such sharp eyes is always welcome here.</p>' +
        '<p class="gwj-text gwj-riddle" style="margin:8px 6px">The journal is full, the riddles are done:<br>thank you for playing, curious one.</p><div class="gwj-mini">' + mini + '</div>' +
        (ccount() >= CREATURES.length ? '<p class="gwj-ribbon2">\u2726 and every creature, too \u2726</p>' : '') + '</div>';
    }
    return '<div class="gwj-intro gwj-center"><h2 class="gwj-h">The Sealed Page</h2><div class="gwj-rule"></div><div class="gwj-seal">G</div>' +
      '<p class="gwj-text gwj-riddle" style="margin:6px 8px">This last page is sealed with wax.<br>It opens when every curiosity is written in.</p>' +
      '<p class="gwj-note" style="margin-top:12px">' + (N - n) + ' still to find.</p>' + (keeper() ? '<p class="gwj-note">Your Keeper of Griffinwood page is kept on the next leaf.</p>' : '') + '</div>';
  }
  function keeperHTML() {
    var cert = '';
    if (GW.Festival && typeof GW.Festival.certificateHTML === 'function') cert = safe(function () { return GW.Festival.certificateHTML(); }) || '';
    if (!cert) cert = '<div class="gwj-cert"><div class="gwj-cert-t">Certificate of Curiosity</div><p class="gwj-text">This certifies that the bearer found every secret in Griffinwood, and was a very good sport about the hen.</p><div class="gwj-cert-line"></div></div>';
    var can = GW.Festival && typeof GW.Festival.start === 'function';
    return '<div class="gwj-intro gwj-keeper"><h2 class="gwj-h gwj-goldh">Keeper of Griffinwood</h2><div class="gwj-rule"></div>' + svgIcon('star') + cert +
      '<p class="gwj-note">A title earned once is kept for good. Resetting the eggs or the Bestiary never takes it away.</p>' +
      (can ? '<p class="gwj-bline"><button type="button" class="gwj-btn gold" data-do="festival">Watch the festival again</button></p>' : '') + '</div>';
  }
  function beastHTML(id) {
    var c = CBYID[id], seen = !!S.sighted[id];
    if (seen) {
      return '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon(id) + '</div><div><div class="gwj-num">' + esc(c.r || groupName(c.g)) + '</div>' +
        '<div class="gwj-title">' + esc(c.n) + (S.fresh[id] ? '<span class="gwj-new">new!</span>' : '') + '</div><p class="gwj-text">' + esc(c.l) + '</p></div></div>';
    }
    return '<div class="gwj-entry missing beast"><div class="gwj-frame">' + svgSil(id) + '<span class="gwj-q">?</span></div><div><div class="gwj-num">' + esc(c.r || groupName(c.g)) + '</div>' +
      '<div class="gwj-title">???</div><p class="gwj-text gwj-hint">' + esc(c.h) + '</p></div></div>';
  }
  function groupName(g) { for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i][0] === g) return GROUPS[i][1]; return ''; }
  function bcoverHTML() {
    var n = ccount(), N = CREATURES.length, bar = '', grid = '', done = n >= N;
    for (var i = 0; i < N; i++) bar += '<i' + (i < n ? ' class="on"' : '') + '></i>';
    CREATURES.forEach(function (c) {
      var f = !!S.sighted[c.id];
      grid += '<button class="gwj-slot' + (f ? '' : ' missing') + '" data-beast="' + c.id + '" title="' + esc(f ? c.n : 'Not yet seen') + '" aria-label="' + esc(f ? c.n : 'Unknown creature') + '">' +
        (f ? svgIcon(c.id) : svgSil(c.id)) + '</button>';
    });
    return '<div class="gwj-intro' + (done ? ' gwj-bdone' : '') + '"><h2 class="gwj-h">The Bestiary</h2><div class="gwj-rule"></div>' +
      '<p class="gwj-sub">Creatures great and small,<br>noted the first time they were spotted</p>' +
      (done ? '<div class="gwj-laurel">' + svgIcon('paw') + '<span>Bestiary complete!</span>' + svgIcon('paw') + '</div>' : '') +
      '<div class="gwj-prog"><b>' + n + '</b> of ' + N + ' creatures</div><div class="gwj-bar" style="--n:' + N + '">' + bar + '</div>' +
      '<div class="gwj-grid gwj-bgrid">' + grid + '</div>' +
      '<p class="gwj-note">' + (done ? 'Every creature of Griffinwood has been seen and sketched. The griffin itself would nod in approval.' :
        'A creature is written in once you have had a good look at it. Some are always about; others visit only at certain hours.') + '</p>' + resetHTML('beasts') + '</div>';
  }
  // v29: Rumours. Things heard about places not yet reached (Velmarrow, for now). Each is written in once you come across it.
  var RUMOURS = [
    { id: 'velmarrow-gate', t: 'The West Gate', h: 'A locked gate somewhere in the castle wall.', l: 'In the castle wall, near the Academy, a gate marked WEST ROAD. Locked "until the road crew finish lunch". Beyond it: a dusty road, low trees, and polite bandits.' },
    { id: 'velmarrow-ferry', t: 'The Rain Ferry', h: 'A crossing that never sails.', l: 'A ferry to Velmarrow is on the south pier\'s list, and always cancelled: it sails only in the rain, by order of the Duchess, and it is never raining hard enough.' },
    { id: 'velmarrow-letter', t: 'A Damp Letter', h: 'Somewhere the post is sorted.', l: 'A pale blue letter in the Owlery, sealed with a gold heron under a raincloud. Postmark: VELMARROW. The owls will not fly that far west.' },
    { id: 'velmarrow-rain', t: 'Rain by Appointment', h: 'Heard somewhere past the desert.', l: 'They say it never stops raining in Velmarrow. They say that is on purpose. The Duchess keeps a small grey cloud, and it is very loyal.' },
    { id: 'velmarrow-towers', t: 'Towers on the Horizon', h: 'Seen from very high up, one day from the city.', l: 'From the Rumbleback Mesas you can see Velmarrow: towers, spires, canal bridges, and a gold heron on the tallest roof, catching the rain in its beak.' },
    { id: 'north-star', t: 'The Falling Star', h: 'Heard north of the orchard.', l: 'Everyone saw it: a star that fell into the great peak to the north, and lit the mountain from inside. It is still glowing. The dwarves of the hold are saying nothing. Gruffly.' },
    { id: 'bellmeadow-count', t: 'The Shepherd\'s Count', h: 'Heard in the high meadows.', l: 'Up in the meadows there is a shepherd who counts his goats by song, one verse a goat. He has never once finished. They say if he ever does, every bell on the mountain will ring at once.' },
    { id: 'corkscrew-door', t: 'The Door in the Cliff', h: 'Heard at the foot of the Corkscrew.', l: 'At the top of the switchbacks is a door carved in the rock, big enough for a ship. A dwarf stands by it, arms folded, saying "not today". Nobody knows what day it would be.' },
    { id: 'gatehall-theories', t: 'Every Dwarf Has a Theory', h: 'Heard in the Gate Hall of the hold.', l: 'Ask any dwarf in the hold about the star and they will tell you it never happened. Then they will tell you their theory. Then they will argue with yours.' },
    { id: 'deeps-forge', t: 'The Fires That Stay Warm', h: 'Heard in the Forge Deeps.', l: 'Down in the Deeps, the forges burn warmer than they should, and at night they burn blue, and nobody feeds them. The forge-master says it is nonsense. The forge-master goes to bed very late.' },
    { id: 'star-chamber', t: 'The Top of the World', h: 'Heard at the very top of the hold.', l: 'At the very top of the mountain there is a round room with a door in the ceiling, made long ago for exactly one reason. The dwarves will tell you it has never been opened. Then they will look away.' },
    { id: 'under-crossways', t: 'The Warm Draught', h: 'Heard at the bottom of the well.', l: 'Some days a warm draught comes up out of the village well, and out from under one flagstone in the castle vault, and from behind one bookcase in the library. All three smell of toast. The moles say this is because of Tuppence. The moles are right.' },
    { id: 'under-glowcaps', t: 'The Lamps That Grow', h: 'Heard in the Glowcap Caverns.', l: 'The mushroom folk say the glowcaps were planted, long ago, by Tall Ones who sang while they worked. The mushroom folk still glow for them, every night, just in case. They say this very slowly.' },
    { id: 'under-streets', t: 'The Town Under the Town', h: 'Heard in the Old Streets.', l: 'There is a whole town down there, they say, the same as ours, every lane, every corner, even the crooked one by the well. The lantern sprites have kept it tidy for three hundred years. They are a little cross that nobody came sooner.' },
    { id: 'under-founders', t: 'The Fountain Is a Door', h: 'Heard in the Founders\' Hall.', l: 'The old folk say the fountain in the square was put there on purpose, right over something, so that nobody would ever lose their way home. Nobody knew over what. Now, of course, everybody does.' },
    { id: 'under-hum', t: 'A Hum Under the Garden', h: 'Heard at the end of a tidied lane.', l: 'In the Sunken Garden, in the Old Wood, a stair goes down into dark water, and something hums there. The moles hear it too, all along the water tunnel. They say it would be rude to ask. They say, if the old wheel ever turned, the water would go down, and you could go and see.' },
    { id: 'east-griffin', t: 'Where Does He Go?', h: 'Heard on the east dock, from nobody in particular.', l: 'Old Thane comes in from the east, sits on his own statue for a while, and goes home again. Everybody waves. Nobody has ever asked where home is. The fishermen say there used to be more of them, in their grandmothers\u2019 grandmothers\u2019 day. A whole sky of them, they say.' },
    { id: 'east-wind', t: 'The Wind Has a Door', h: 'Heard in Highstring, on the Windsteps.', l: 'The kite-makers say that the wind lives in the mountain, and comes out every morning by its own front door. It has never once been late. So when it did not come at all, for a whole week, nobody was frightened. They were worried about it.' },
    { id: 'east-keeper', t: 'Must Like Clouds', h: 'Heard on the High Steps, all at once, from somebody who had been saving it up.', l: 'Forty years ago there was an advertisement in a small newspaper: WEATHER-KEEPER WANTED. MUST LIKE CLOUDS. Mizzle was the only one who answered. The people who placed it had already gone out when Mizzle arrived. They had left the kettle on, and a note to say they would not be long.' },
    { id: 'east-feather', t: 'It Fell. It Is a Thing Feathers Do', h: 'Heard at the Aerie, from four griffins at once.', l: 'The day before you found a gold feather on the east dock, Old Thane was seen pulling one out, looking at it, and practising dropping it. He dropped it nine times. Asked about it afterwards, he said that he had a cold.' },
    { id: 'march-hills', t: 'Just for a Minute', h: 'Heard in the golden grasslands of Embermarch.', l: 'There were a great many dragons once, walking to the red mountains. Three of them said they would just lie down for a minute, and the others should go on ahead. The Thimblings put a blanket over them. Then it was spring, and the blanket grew.' },
    { id: 'march-monkeys', t: 'Nobody Gets Out', h: 'Heard at the High Pools, from a monkey with her eyes shut.', l: 'Granny Yuzu got into the bottom pool sixty years ago, for a minute. It was so nice that she stayed. Her family brings her lunch. She has not seen her own knees since, and says she does not miss them.' },
    { id: 'march-lanterns', t: 'Every One Is Somebody\u2019s', h: 'Heard in Lanternfall, by the light of a great many lanterns.', l: 'When somebody is born in Lanternfall, Wick hangs a lantern for them. When somebody goes away, he lights it anyway. There is one at the very back, small and green, that has been lit every night for longer than anyone can remember. It has a trowel on it.' },
    { id: 'march-chair', t: 'Only a Habit', h: 'Heard on the Long Table, in Bigmorrow, from somebody laying it.', l: 'There are four of them at supper, and five places. There have been five places for three hundred years. If you ask, they say that it is easier to count in fives.' },
    { id: 'march-leeks', t: 'Do Not Weed', h: 'Heard in the Tall Garden, from a robin.', l: 'Every spring somebody very large comes out with a very large pot of paint, and paints the same six words on the same label, and looks round to see if anybody is watching. Everybody always is. Nobody has ever said.' },
  ];
  var RUMOUR_KEY = 'griffinwood-rumours-v1';
  function rumoursHeard() { try { return JSON.parse(localStorage.getItem(RUMOUR_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function rumoursHTML() {
    var heard = rumoursHeard(), RR = RUMOURS.filter(function (r) { return rumourRegion(r) === S.bookId || !BBYID[S.bookId] || S.bookId === 'griffinwood'; }), n = RR.filter(function (r) { return heard[r.id]; }).length;
    return '<h2 class="gwj-h">Rumours</h2><div class="gwj-rule"></div><p class="gwj-sub">' + (S.bookId === 'north' ? 'Of the mountain, the hold,<br>and a star that fell' : S.bookId === 'march' ? 'Of a country made mostly of grass,<br>and what is underneath it' : S.bookId === 'east' ? 'Of the sea to the east,<br>and who flew over it' : S.bookId === 'under' ? 'Of the warm dark under the village,<br>and what moles say in it' : 'Of Velmarrow, a far-off city in the west,<br>ruled by a duchess who is always slightly damp') + '</p>' +
      RR.map(function (r) {
        return heard[r.id] ? '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon('star') + '</div><div><div class="gwj-title">' + esc(r.t) + '</div><p class="gwj-text">' + esc(r.l) + '</p></div></div>'
          : '<div class="gwj-entry missing"><div class="gwj-frame">?</div><div><div class="gwj-title">???</div><p class="gwj-text gwj-riddle">' + esc(r.h) + '</p></div></div>';
      }).join('') + '<p class="gwj-note">' + n + ' of ' + RR.length + ' heard. More will surely follow' + (S.bookId === 'march' ? ', further on.' : S.bookId === 'east' ? ', further out.' : S.bookId === 'under' ? ', further down.' : ', along the road.') + '</p>';
  }
  // v32: the Velmarrow Mystery. Twelve clue slots (js/velmarrow-ui.js, GW.Mystery); found clues are written in, open ones show a hint,
  //   slots for districts not yet open show only a question mark.
  function mysteryHTML() {
    var L = [], n = 0; try { L = GW.Mystery.list(); n = GW.Mystery.count(); } catch (e) { /* no store */ }
    return '<h2 class="gwj-h">The Velmarrow Mystery</h2><div class="gwj-rule"></div><p class="gwj-sub">The rain never stops. The canals never rise.<br>Not one drop. Why?</p>' +
      L.map(function (c) {
        if (c.found) return '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon('star') + '</div><div><div class="gwj-title">' + esc(c.t) + '</div><p class="gwj-text">' + esc(c.l) + '</p></div></div>';
        return '<div class="gwj-entry missing"><div class="gwj-frame">?</div><div><div class="gwj-title">???</div><p class="gwj-text gwj-riddle">' + esc(c.open ? c.h : 'Somewhere in Velmarrow, not yet reached.') + '</p></div></div>';
      }).join('') + (n >= L.length ? '<p class="gwj-note"><b>Solved.</b> A city that never dries, and never forgets. And now, neither will you.</p>' : '<p class="gwj-note">' + n + ' of ' + L.length + ' clues. The Duchess, of course, is saying nothing.</p>');   // v36
  }
  // v37: the Falling Star (js/star-ui.js, GW.StarMystery): the same layout as the Velmarrow page
  function starHTML() {
    var L = [], n = 0; try { L = GW.StarMystery.list(); n = GW.StarMystery.count(); } catch (e) { /* no store */ }
    return '<h2 class="gwj-h">The Falling Star</h2><div class="gwj-rule"></div><p class="gwj-sub">Everyone saw it fall into the mountain.<br>Nobody agrees on why it is still glowing.</p>' +
      L.map(function (c) {
        if (c.found) return '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon('star') + '</div><div><div class="gwj-title">' + esc(c.t) + '</div><p class="gwj-text">' + esc(c.l) + '</p></div></div>';
        return '<div class="gwj-entry missing"><div class="gwj-frame">?</div><div><div class="gwj-title">???</div><p class="gwj-text gwj-riddle">' + esc(c.open ? c.h : 'Somewhere further up the road north.') + '</p></div></div>';
      }).join('') + ((GW.StarHome && GW.StarHome.done && GW.StarHome.done()) ? '<p class="gwj-note"><b>Solved.</b> It fell asleep on its way home, and the mountain kept it warm. Look up, any clear night.</p>' : '<p class="gwj-note">' + n + ' of ' + L.length + ' clues. The dwarves are, of course, saying nothing. Gruffly.</p>');
  }
  // v43: Who Dug the Tunnels? (js/under-ui.js, GW.DigMystery): the same layout again
  function digHTML() {
    var L = [], n = 0; try { L = GW.DigMystery.list(); n = GW.DigMystery.count(); } catch (e) { /* no store */ }
    var done = !!(GW.Under && GW.Under.flag && GW.Under.flag('finale'));
    return '<h2 class="gwj-h">Who Dug the Tunnels?</h2><div class="gwj-rule"></div><p class="gwj-sub">They run under every house in Griffinwood.<br>Somebody dug them on purpose.</p>' +
      L.map(function (c) {
        if (c.found) return '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon('star') + '</div><div><div class="gwj-title">' + esc(c.t) + '</div><p class="gwj-text">' + esc(c.l) + '</p></div></div>';
        return '<div class="gwj-entry missing"><div class="gwj-frame">?</div><div><div class="gwj-title">???</div><p class="gwj-text gwj-riddle">' + esc(c.h) + '</p></div></div>';
      }).join('') + (done ? '<p class="gwj-note"><b>Solved.</b> The founders dug down to be safe, and climbed up to build it all again in the light. Griffinwood was built twice.</p>' : '<p class="gwj-note">' + n + ' of ' + L.length + ' clues. The moles are, of course, too polite to guess out loud.</p>');
  }
  // v48: Why Only One? (js/east-ui.js, GW.EastMystery): the same layout again
  function eastHTML() {
    var L = [], n = 0; try { L = GW.EastMystery.list(); n = GW.EastMystery.count(); } catch (e) { /* no store */ }
    return '<h2 class="gwj-h">Why Only One?</h2><div class="gwj-rule"></div><p class="gwj-sub">There are griffins on everything in Griffinwood.<br>Only one ever comes to visit.</p>' +
      L.map(function (c) {
        if (c.found) return '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon('gold-feather') + '</div><div><div class="gwj-title">' + esc(c.t) + '</div><p class="gwj-text">' + esc(c.l) + '</p></div></div>';
        return '<div class="gwj-entry missing"><div class="gwj-frame">?</div><div><div class="gwj-title">???</div><p class="gwj-text gwj-riddle">' + esc(c.h) + '</p></div></div>';
      }).join('') + ((GW.East && GW.East.has('end')) ? '<p class="gwj-note"><b>Solved.</b> It was his turn, and he liked it too much to say so. There were always more of them, and they were always watching.</p>' : '<p class="gwj-note">' + n + ' of ' + L.length + ' clues. Old Thane, when asked, looks at the sea.</p>');
  }
  // v53: The Story So Far (js/march-ui.js, GW.March), and the two films again
  function marchHTML() {
    var M = GW.March, seen = false, L = M.STORY.map(function (c) {
      if (M.has(c.k)) return '<div class="gwj-entry found"><div class="gwj-frame">' + svgIcon({ awake: 'smudge-down', packed: 'moss-packed', flown: 'not-a-shawl', friends: 'his-own-size', road: 'combed-grass', springs: 'sponge-pop', flame: 'first-flame', mylantern: 'own-lantern', bigmorrow: 'a-lift-home', kept: 'in-a-teacup', home: 'will-be-back', visited: 'a-visit' }[c.k] || 'under-the-wing') + '</div><div><div class="gwj-title">' + esc(c.t) + '</div><p class="gwj-text">' + esc(c.l) + '</p></div></div>';
      var first = !seen; seen = true; return '<div class="gwj-entry missing"><div class="gwj-frame">?</div><div><div class="gwj-title">???</div>' + (first ? '<p class="gwj-text gwj-riddle">' + esc(c.h) + '</p>' : '') + '</div></div>';
    }).join('');
    return '<h2 class="gwj-h">The Story So Far</h2><div class="gwj-rule"></div><p class="gwj-sub">How Smudge woke up,<br>and where he went</p>' + L + (M.has('flown') ? '<p class="gwj-note"><button type="button" class="gwj-link" data-do="film-flight">Watch the flight again \u25b8</button>' + (M.has('home') ? '<br><button type="button" class="gwj-link" data-do="film-kept">Watch her come home again \u25b8</button>' : '') + (M.has('flame') ? '<br><button type="button" class="gwj-link" data-do="film-flame">Watch the big sneeze again \u25b8</button>' : '') + '</p>' : M.has('awake') ? '<p class="gwj-note"><button type="button" class="gwj-link" data-do="film-wake">Watch him wake up again \u25b8</button></p>' : '<p class="gwj-note">It has not started yet. It is nearly awake.</p>');
  }
  function pageHTML(p, i, side) {
    var inner = p.kind === 'rcover' ? rcoverHTML() : p.kind === 'library' ? libraryHTML() : p.kind === 'star' ? starHTML() : p.kind === 'dig' ? digHTML() : p.kind === 'march' ? marchHTML() : p.kind === 'east' ? eastHTML() : p.kind === 'mystery' ? mysteryHTML() : p.kind === 'rumours' ? rumoursHTML() : p.kind === 'intro' ? introHTML() : p.kind === 'finale' ? finaleHTML() : p.kind === 'bcover' ? bcoverHTML() : p.kind === 'keeper' ? keeperHTML() :
      p.kind === 'beasts' ? '<h2 class="gwj-h">' + esc(p.title) + '</h2><div class="gwj-rule"></div>' + p.ids.map(beastHTML).join('') :
      '<h2 class="gwj-h">' + esc(p.title) + '</h2><div class="gwj-rule"></div>' + p.idx.map(entryHTML).join('');
    return '<section class="gwj-page ' + side + (p.idx && p.idx.length > 4 ? ' gwj-dense' : '') + '"><div class="gwj-body">' + inner + '</div><div class="gwj-foot">— ' + (i + 1) + ' —</div></section>';
  }

  function render(dir) {
    if (!S.book) return;
    var pages = buildPages(), single = isSingle(), step = single ? 1 : 2, last = pages.length - 1, html;
    S.page = Math.max(0, Math.min(S.page, last));
    if (!single) S.page -= S.page % 2;
    S.book.classList.toggle('gwj-single', single);
    if (single) html = pageHTML(pages[S.page], S.page, 'only');
    else html = pageHTML(pages[S.page], S.page, 'left') + (pages[S.page + 1] ? pageHTML(pages[S.page + 1], S.page + 1, 'right') : '<section class="gwj-page right"></section>');
    var spread = S.book.querySelector('.gwj-spread');
    spread.innerHTML = html;
    spread.className = 'gwj-spread' + (dir > 0 ? ' gwj-turn-n' : dir < 0 ? ' gwj-turn-p' : '');
    var prev = S.book.querySelector('.gwj-prev'), next = S.book.querySelector('.gwj-next');
    prev.disabled = S.page <= 0; next.disabled = S.page + step > last;
    var bt = (BBYID[S.bookId] || BOOKS[0]).t;
    S.book.querySelector('.gwj-pn').textContent = bt + ' \u00b7 ' + (single ? ((S.page + 1) + ' / ' + pages.length) :
      ((S.page + 1) + (pages[S.page + 1] ? '–' + (S.page + 2) : '') + ' / ' + pages.length));
  }
  function turn(d) {
    var pages = buildPages(), step = isSingle() ? 1 : 2, np = S.page + d * step;
    if (np < 0 || np > pages.length - 1) return;
    S.page = np; S.confirm = null; sfx('page'); render(d);
  }
  function setBook(id) {
    if (!BBYID[id]) id = 'griffinwood';
    S.pages[S.bookId] = S.page; S.bookId = id; S.page = S.pages[id] || 0; S.confirm = null;
    if (S.book) { var B = BBYID[id], rb = S.book.querySelector('.gwj-ribbon'); S.book.setAttribute('data-book', id); if (rb) rb.style.background = B.col; S.ov.setAttribute('aria-label', B.t + ' (Curiosity Journal)'); }
  }
  function gotoBook(id, kind) { setBook(id); if (kind) S.page = pageOfKind(kind); sfx('page'); render(1); updateBadge(); }
  function gotoPage(p) { var was = S.page; S.confirm = null; S.page = p; if (!isSingle()) S.page -= S.page % 2; if (S.page !== was) { sfx('page'); render(S.page > was ? 1 : -1); } }
  function goto(idx) { var p = pageOfEgg(idx), was = S.page; S.page = p; if (!isSingle()) S.page -= S.page % 2; if (S.page !== was) { sfx('page'); render(S.page > was ? 1 : -1); } }

  // ------------------------------------------------------------------ DOM build
  function stop(e) { e.stopPropagation(); }
  function guard(el) {   // keep pointer, touch and wheel events away from the Phaser canvas / window listeners
    ['pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup', 'mousemove', 'touchstart', 'touchend', 'touchmove', 'wheel', 'click', 'dblclick', 'contextmenu'].forEach(function (t) {
      el.addEventListener(t, stop, { passive: true });
    });
  }
  function buildButton() {
    // v42: a little shelf of seven book spines; each opens its own book
    var b = document.createElement('div');
    b.id = 'gwj-shelf'; b.setAttribute('role', 'toolbar'); b.setAttribute('aria-label', 'The Journal Library');
    b.innerHTML = BOOKS.map(function (B) {
      return '<button type="button" class="gwj-spine" data-book="' + B.id + '" aria-label="Open ' + esc(B.t) + '" title="' + esc(B.t) + '" style="--sc:' + B.col + ';--sb:' + B.band + '"><i></i><span class="gwj-dot"></span></button>';
    }).join('');
    guard(b);
    b.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('.gwj-spine') : null; if (!t) return;
      var id = t.getAttribute('data-book');
      if (S.open && S.bookId === id) { api.close(); return; }
      api.openBook(id);
    });
    var foundEl = document.getElementById('found'), card = foundEl && foundEl.closest ? foundEl.closest('.card') : null;
    if (card) {
      card.classList.add('gwj-eggcard');
      var tn = card.firstChild;
      if (tn && tn.nodeType === 3 && /\S/.test(tn.nodeValue)) { var sp = document.createElement('span'); sp.className = 'gwj-eglabel'; tn.parentNode.insertBefore(sp, tn); sp.appendChild(tn); }
      var wrap = document.createElement('span'); wrap.className = 'gwj-count';
      while (card.firstChild) wrap.appendChild(card.firstChild);
      card.appendChild(b); card.appendChild(wrap);
    }
    else {
      var hud = document.getElementById('hud');
      if (hud) hud.appendChild(b);
      else { b.style.position = 'fixed'; b.style.top = '10px'; b.style.right = '10px'; b.style.zIndex = '1500'; document.body.appendChild(b); }
    }
    return b;
  }
  function buildOverlay() {
    var ov = document.createElement('div');
    ov.id = 'gwj-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Curiosity Journal');
    ov.innerHTML = '<div class="gwj-book"><div class="gwj-ribbon"></div><span class="gwj-corner tl"></span><span class="gwj-corner tr"></span><span class="gwj-corner bl"></span><span class="gwj-corner br"></span>' +
      '<div class="gwj-spread"></div><div class="gwj-nav"><button type="button" class="gwj-prev" aria-label="Previous page">◀</button><span class="gwj-pn"></span>' +
      '<button type="button" class="gwj-next" aria-label="Next page">▶</button></div><button type="button" class="gwj-x" aria-label="Close journal">✕</button></div>';
    guard(ov);
    var book = ov.querySelector('.gwj-book');
    ov.addEventListener('click', function (e) {
      if (e.target === ov) { api.close(); return; }
      var t = e.target.closest ? e.target.closest('button') : null; if (!t) return;
      if (t.classList.contains('gwj-x')) api.close();
      else if (t.classList.contains('gwj-prev')) turn(-1);
      else if (t.classList.contains('gwj-next')) turn(1);
      else if (t.hasAttribute('data-do')) {
        var dd = t.getAttribute('data-do');
        if (dd === 'ask-eggs') { S.confirm = 'eggs'; sfx('click'); render(0); }
        else if (dd === 'ask-beasts') { S.confirm = 'beasts'; sfx('click'); render(0); }
        else if (dd === 'cancel') { S.confirm = null; sfx('click'); render(0); }
        else if (dd === 'reset-eggs') doReset('eggs');
        else if (dd === 'reset-beasts') doReset('beasts');
        else if (dd.indexOf('film-') === 0) { api.close(); safe(function () { GW.Cutscene.play(GW.Cutscene[{ 'film-wake': 'WAKE', 'film-flight': 'FLIGHT', 'film-flame': 'FLAME', 'film-kept': 'KEPT' }[dd]], {}); }); }
        else if (dd === 'festival') { api.close(); if (GW.Festival && GW.Festival.start) safe(function () { GW.Festival.start(); }); }
      }
      else if (t.hasAttribute('data-book')) gotoBook(t.getAttribute('data-book'));
      else if (t.hasAttribute('data-goto')) goto(+t.getAttribute('data-goto'));
      else if (t.hasAttribute('data-beast')) gotoPage(pageOfBeast(t.getAttribute('data-beast')));
      else if (t.hasAttribute('data-page')) gotoPage(pageOfKind(t.getAttribute('data-page')));
    });
    var sx = null, sy = 0;   // swipe to turn pages on touch screens
    book.addEventListener('touchstart', function (e) { var t = e.touches[0]; if (e.touches.length === 1) { sx = t.clientX; sy = t.clientY; } }, { passive: true });
    book.addEventListener('touchend', function (e) {
      if (sx == null) return; var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dy) < 45) turn(dx < 0 ? 1 : -1);
    }, { passive: true });
    document.body.appendChild(ov);
    S.ov = ov; S.book = book;
  }
  function onKey(e) {
    if (!S.open) return;
    var k = e.key;
    if (k === 'Escape' || k === 'Esc') { api.close(); }
    else if (k === 'ArrowRight' || k === 'PageDown') turn(1);
    else if (k === 'ArrowLeft' || k === 'PageUp') turn(-1);
    else if (k === 'Tab') {   // keep focus inside the book
      var f = S.ov.querySelectorAll('button:not([disabled])'); if (!f.length) return;
      var a = document.activeElement, first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (a === first || !S.ov.contains(a))) { last.focus(); e.preventDefault(); }
      else if (!e.shiftKey && (a === last || !S.ov.contains(a))) { first.focus(); e.preventDefault(); }
      e.stopPropagation(); return;
    } else return e.stopPropagation();
    e.preventDefault(); e.stopPropagation();
  }
  function updateBadge() {
    if (!S.btn) return;
    var nn = newCount(), n = count(), fresh = {};
    S.eggs.forEach(function (e) { if (S.found[e.id] && !S.seen[e.id]) fresh[regionOf(e)] = true; });
    CREATURES.forEach(function (c) { if (S.sighted[c.id] && !S.seen[c.id]) fresh.beasts = true; });
    Array.prototype.forEach.call(S.btn.querySelectorAll('.gwj-spine'), function (sp) {
      var id = sp.getAttribute('data-book'), B = BBYID[id], p = id === 'beasts' ? { n: ccount(), N: CREATURES.length } : rprog(id);
      sp.classList.toggle('gwj-has-new', !!fresh[id]); sp.classList.toggle('gwj-cur', S.open && S.bookId === id); sp.classList.toggle('gwj-full', p.N > 0 && p.n >= p.N);
      sp.title = B.t + ' (' + p.n + ' of ' + p.N + (fresh[id] ? ', new!' : '') + ')';
    });
    S.btn.title = 'Curiosity Journal (' + n + ' of ' + S.eggs.length + ' eggs, ' + ccount() + ' of ' + CREATURES.length + ' creatures' + (nn ? ', ' + nn + ' new' : '') + ')';
  }

  // ------------------------------------------------------------------ public API
  var api = {
    install: function (opts) {
      return safe(function () {
        S.opts = opts || {};
        S.eggs = mergeEggs(S.opts.eggs);
        readFound();
        loadSighted();
        var seen = loadSet(SEEN_KEY); S.seen = {};
        if (seen) seen.forEach(function (id) { S.seen[id] = true; });
        else { for (var k in S.found) S.seen[k] = true; for (k in S.sighted) S.seen[k] = true; saveSeen(); }   // first run: nothing is "new"
        if (!S.installed) {
          var st = document.createElement('style'); st.id = 'gwj-style'; st.textContent = CSS; document.head.appendChild(st);
          S.btn = buildButton(); buildOverlay();
          window.addEventListener('keydown', onKey, true);
          window.addEventListener('resize', function () { if (S.open) render(0); });
          S.installed = true;
        }
        updateBadge();
        return api;
      });
    },
    refresh: function () {
      safe(function () { if (!S.installed) return; readFound(); loadSighted(); updateBadge(); if (S.open) render(0); });
    },
    open: function (page, book) {
      safe(function () {
        if (!S.installed) return;
        readFound();
        if (book) setBook(book);
        if (typeof page === 'number') { if (!book) setBook('griffinwood'); S.page = page; }
        else if (typeof page === 'string') { if (!book) setBook(page === 'bcover' || page === 'beasts' ? 'beasts' : page === 'mystery' ? 'velmarrow' : page === 'star' ? 'north' : page === 'dig' ? 'under' : page === 'march' ? 'march' : page === 'east' ? 'east' : 'griffinwood'); S.page = pageOfKind(page); }
        else {
          var nw = S.eggs.map(function (e, i) { return S.found[e.id] && !S.seen[e.id] ? i : -1; }).filter(function (i) { return i >= 0; });
          var nb = CREATURES.filter(function (c) { return S.sighted[c.id] && !S.seen[c.id]; });
          if (book) { var mine = nw.filter(function (i) { return regionOf(S.eggs[i]) === book; }); if (mine.length) S.page = pageOfEgg(mine[0]); else if (book === 'beasts' && nb.length) S.page = pageOfBeast(nb[0].id); }
          else if (nw.length) { setBook(regionOf(S.eggs[nw[0]])); S.page = count() >= S.eggs.length ? (setBook('griffinwood'), pageOfKind('finale')) : pageOfEgg(nw[0]); }
          else if (nb.length) { setBook('beasts'); S.page = ccount() >= CREATURES.length ? 0 : pageOfBeast(nb[0].id); }
        }
        S.fresh = {}; for (var f in S.found) if (!S.seen[f]) S.fresh[f] = true;
        for (f in S.sighted) if (!S.seen[f]) S.fresh[f] = true;   // tagged "new!" while this visit lasts
        S.open = true; S.lastFocus = document.activeElement;
        S.ov.classList.add('gwj-open'); document.body.classList.add('gw-journal-open');
        render(0);
        for (var k in S.found) S.seen[k] = true;
        for (k in S.sighted) S.seen[k] = true;
        saveSeen(); updateBadge(); sfx('page');
        var x = S.ov.querySelector('.gwj-x'); if (x) try { x.focus({ preventScroll: true }); } catch (e) {}
        if (typeof S.opts.onOpen === 'function') safe(function () { S.opts.onOpen(); });
      });
    },
    close: function () {
      safe(function () {
        if (!S.open) return;
        S.open = false; S.confirm = null; S.ov.classList.remove('gwj-open'); document.body.classList.remove('gw-journal-open'); updateBadge();
        sfx('close');
        if (S.lastFocus && S.lastFocus.focus) try { S.lastFocus.focus({ preventScroll: true }); } catch (e) {}
        if (typeof S.opts.onClose === 'function') safe(function () { S.opts.onClose(); });
      });
    },
    sighted: function (id) {   // record a Bestiary creature; returns true the first time
      return !!safe(function () {
        if (!CBYID[id]) return false;
        if (!S.installed) loadSighted();
        if (S.sighted[id]) return false;
        S.sighted[id] = true; saveSighted();
        if (S.installed) { updateBadge(); if (S.open) render(0); }
        return true;
      });
    },
    rumour: function (id) {   // v29: note a rumour (Velmarrow); returns true the first time
      return !!safe(function () {
        if (!RUMOURS.some(function (r) { return r.id === id; })) return false;
        var h = rumoursHeard(); if (h[id]) return false; h[id] = true;
        try { localStorage.setItem(RUMOUR_KEY, JSON.stringify(h)); } catch (e) { /* private mode */ }
        if (S.installed && S.open) render(0);
        return true;
      });
    },
    rumours: function () { var h = rumoursHeard(); return RUMOURS.map(function (r) { return { id: r.id, title: r.t, heard: !!h[r.id] }; }); },
    reset: function (kind) { safe(function () { if (S.installed && (kind === 'eggs' || kind === 'beasts')) doReset(kind); }); },
    isKeeper: function () { return keeper(); },
    isSighted: function (id) { if (!S.installed) loadSighted(); return !!S.sighted[id]; },
    bestiary: function () { if (!S.installed) loadSighted(); return CREATURES.map(function (c) { return { id: c.id, group: c.g, name: c.n, lore: c.l, hint: c.h, seen: !!S.sighted[c.id] }; }); },
    toggle: function () { if (S.open) api.close(); else api.open(); },
    openBook: function (id, page) { api.open(page, BBYID[id] ? id : 'griffinwood'); },   // v42
    book: function () { return S.bookId; },
    books: function () { return BOOKS.map(function (B) { var p = B.id === 'beasts' ? { n: ccount(), N: CREATURES.length } : rprog(B.id); return { id: B.id, title: B.t, found: p.n, total: p.N }; }); },
    regionOf: function (id) { var e = null; S.eggs.forEach(function (x) { if (x.id === id) e = x; }); return e ? regionOf(e) : null; },
    isOpen: function () { return S.open; },
    // for tests / the lead: riddle and title data (read-only copies)
    paintIcon: function (g, id, x, y) { (ICONS[id] || ICONS.star).forEach(function (row, j) { for (var i = 0; i < 16; i++) { var c = PAL[(row || '').charAt(i)]; if (c) { g.fillStyle = c; g.fillRect(x + i, y + j, 1, 1); } } }); },   // v56: the same picture, on a shelf (js/home-art.js)
    icon: function (id) { return svgIcon(ICONS[id] ? id : 'star'); },   // inline SVG pixel icon for an egg or creature id
    entries: function () { return S.eggs.map(function (e) { var d = DATA[e.id] || {}; return { id: e.id, title: d.t || e.id, riddle: (d.r || []).slice(), found: !!S.found[e.id], room: e.room || null, book: regionOf(e) }; }); }
  };
  GW.Journal = api;
})();
