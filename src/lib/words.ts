// Friendly words for sync codes: three words and four digits, e.g. "otter-maple-comet-4821".
// 237 words ^ 3 x 10,000 is about 130 billion codes; the API also limits wrong guesses.
export const WORDS = `acorn amber anchor apple arrow aspen atlas autumn bagel bamboo banjo basil beacon beetle berry birch
biscuit bison blossom bluebird bonbon breeze brook bubble buckle cactus camel candle canoe canyon caramel carrot
cashew castle cedar celery cherry chestnut cider cinnamon clover cobalt coconut comet compass copper coral cotton
cougar crayon cricket crystal cupcake daisy dolphin donut dragon drum dune eagle ember emerald falcon feather fern
fiddle firefly flamingo flint forest fossil fox frost galaxy garnet gecko geyser ginger glacier globe goose granite
grape grove guitar harbor harp hazel hedgehog heron hickory honey hopper husky iceberg igloo indigo iris island ivy
jade jaguar jasmine jelly jigsaw juniper kayak kettle kiwi koala ladder lagoon lantern lark lava lemon lilac lily
lime llama lobster locket lotus lynx magnet mango maple marble meadow melon meteor mint mitten moose moss muffin
nectar nebula nutmeg oak oasis ocean olive onyx orbit orchid otter owl paddle panda papaya parrot peach pebble
pecan pelican pepper pickle pine pistachio planet plum pocket pony poppy prairie pretzel puffin pumpkin quartz
quill rabbit radish rainbow raven reef ribbon river robin rocket rose ruby saffron salmon sapphire satchel sequoia
shell sierra silver sparrow spruce squirrel star stone summit sunflower swan tamarind tango teapot thistle thunder
tiger timber topaz tortoise toucan trail tulip tundra turnip turtle velvet violet volcano waffle walnut walrus
willow wombat yarrow yeti zebra zephyr zinnia breadcrumb bluejay cloud lighthouse pinecone snowflake sundial
tadpole thimble whistle windmill`.split(/\s+/).filter(Boolean);
