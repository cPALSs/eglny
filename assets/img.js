/** Display-sized image helpers. Full-resolution files stay on disk for lightbox zoom. */
(function () {
  /* BEGIN IMG META */
  const IMG_META = {
  "assets/food-menu/2027/annies-jammies/logo.jpg": {
    "thumb": 192,
    "view": 400
  },
  "assets/food-menu/2027/applesbyterri/caramel-apples.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/applesbyterri/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/applesbyterri/oatmeal-lace-cookies.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/baboy-boys/lechon-rice-plate.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/food-menu/2027/baboy-boys/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/baboy-boys/lumpia.jpg": {
    "thumb": 144,
    "view": 720
  },
  "assets/food-menu/2027/baboy-boys/sisig-rice-plate.jpg": {
    "thumb": 144,
    "view": 720
  },
  "assets/food-menu/2027/boba-meet-up/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/boba-meet-up/strawberry-delight.jpg": {
    "thumb": 173,
    "view": 1080
  },
  "assets/food-menu/2027/bobette-tea/fruit-green-tea.jpg": {
    "thumb": 144,
    "view": 810
  },
  "assets/food-menu/2027/bobette-tea/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/bobette-tea/milk-tea.jpg": {
    "thumb": 144,
    "view": 1080
  },
  "assets/food-menu/2027/chez-chibi-bakery/cookies-and-pastries.jpg": {
    "thumb": 192,
    "view": 695
  },
  "assets/food-menu/2027/chez-chibi-bakery/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/chez-chibi-bakery/macarons.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/dellsubi/burnt-cream-musubi.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/dellsubi/keiki-musubi.jpg": {
    "thumb": 192,
    "view": 530
  },
  "assets/food-menu/2027/dellsubi/logo.jpg": {
    "thumb": 192,
    "view": 1080
  },
  "assets/food-menu/2027/dellsubi/musubi-roll.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/dellsubi/spam-musubi-og.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/dellsubi/surf-turf-musubi.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/divine-bake-house/cookies-gourmet-stuffed.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/food-menu/2027/divine-bake-house/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/fairy-bites-delicacies/banana-cream-cheese-turon.jpg": {
    "thumb": 192,
    "view": 842
  },
  "assets/food-menu/2027/fairy-bites-delicacies/beef-tapa-rice-plate.jpg": {
    "thumb": 192,
    "view": 600
  },
  "assets/food-menu/2027/fairy-bites-delicacies/churros.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/fairy-bites-delicacies/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/fairy-bites-delicacies/lumpia.jpg": {
    "thumb": 170,
    "view": 1062
  },
  "assets/food-menu/2027/fairy-bites-delicacies/mango-cream-cheese-turon.jpg": {
    "thumb": 192,
    "view": 800
  },
  "assets/food-menu/2027/fairy-bites-delicacies/sisig-rice-plate.jpg": {
    "thumb": 192,
    "view": 864
  },
  "assets/food-menu/2027/gim-belly/bbq-chicken-plate.jpg": {
    "thumb": 144,
    "view": 720
  },
  "assets/food-menu/2027/gim-belly/garlic-shrimp-plate.jpg": {
    "thumb": 144,
    "view": 720
  },
  "assets/food-menu/2027/gim-belly/kalbi-short-ribs-plate.jpg": {
    "thumb": 149,
    "view": 720
  },
  "assets/food-menu/2027/gim-belly/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/gim-belly/pork-belly-plate.jpg": {
    "thumb": 166,
    "view": 640
  },
  "assets/food-menu/2027/gim-belly/pork-chops-plate.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/food-menu/2027/happy-foods/garlic-butter-shrimp-plate-hawaiian-style.jpg": {
    "thumb": 192,
    "view": 800
  },
  "assets/food-menu/2027/happy-foods/garlic-noodles-shrimp.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/food-menu/2027/happy-foods/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/happy-foods/spam-musubi.jpg": {
    "thumb": 192,
    "view": 600
  },
  "assets/food-menu/2027/heavenly-butterfly-bakery/logo.jpg": {
    "thumb": 192,
    "view": 400
  },
  "assets/food-menu/2027/heavenly-butterfly-bakery/rice-krispie-treats.jpg": {
    "thumb": 192,
    "view": 225
  },
  "assets/food-menu/2027/hey-mango/logo.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/hey-mango/mango-drinks.jpg": {
    "thumb": 154,
    "view": 961
  },
  "assets/food-menu/2027/hey-mango/mango-sticky-rice-ube-mochi.jpg": {
    "thumb": 144,
    "view": 1086
  },
  "assets/food-menu/2027/hey-mango/mango-sticky-rice.jpg": {
    "thumb": 192,
    "view": 1402
  },
  "assets/food-menu/2027/jar-bakery/focaccia-mix.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/food-menu/2027/jar-bakery/logo.jpg": {
    "thumb": 192,
    "view": 400
  },
  "assets/food-menu/2027/jar-bakery/olive-oil.jpg": {
    "thumb": 102,
    "view": 447
  },
  "assets/food-menu/2027/jar-bakery/seasoning-rubs.jpg": {
    "thumb": 192,
    "view": 720
  },
  "assets/food-menu/2027/jar-bakery/soup-mix.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/food-menu/2027/jerky-jerky/beef-jerky.jpg": {
    "thumb": 192,
    "view": 1440
  },
  "assets/food-menu/2027/jerky-jerky/freeze-dried-candy.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/food-menu/2027/jerky-jerky/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/kingsley-eats/buldak-balls-spicy.jpg": {
    "thumb": 192,
    "view": 1024
  },
  "assets/food-menu/2027/kingsley-eats/corn-dogs-korean.jpg": {
    "thumb": 127,
    "view": 554
  },
  "assets/food-menu/2027/kingsley-eats/lemonade-flavored.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/kingsley-eats/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/maiz-mexican-catering/crispy-pork-belly-tacos.jpg": {
    "thumb": 126,
    "view": 785
  },
  "assets/food-menu/2027/maiz-mexican-catering/grilled-shrimp-tacos.jpg": {
    "thumb": 126,
    "view": 786
  },
  "assets/food-menu/2027/maiz-mexican-catering/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/mr-cane/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/mr-cane/sugarcane-juice.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/mr-cane/vietnamese-coffee-latte.jpg": {
    "thumb": 172,
    "view": 1077
  },
  "assets/food-menu/2027/mr-pops/cotton-candy.jpg": {
    "thumb": 138,
    "view": 720
  },
  "assets/food-menu/2027/mr-pops/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/mr-pops/popcorn.jpg": {
    "thumb": 192,
    "view": 600
  },
  "assets/food-menu/2027/my-lumpia-lady/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/my-lumpia-lady/lumpia.jpg": {
    "thumb": 192,
    "view": 960
  },
  "assets/food-menu/2027/myzz-piggyz-tiger-bite/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/myzz-piggyz-tiger-bite/meat-skewers.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/myzz-piggyz-tiger-bite/pork-eggrolls.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/next-gen-lemonade/lemonade.jpg": {
    "thumb": 192,
    "view": 600
  },
  "assets/food-menu/2027/next-gen-lemonade/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/pitayas-locas/aguas-frescas.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/food-menu/2027/pitayas-locas/fruit-cups.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/food-menu/2027/pitayas-locas/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/pop-berry/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/pop-berry/tanghulu.jpg": {
    "thumb": 145,
    "view": 905
  },
  "assets/food-menu/2027/purrfect-popcorn/logo.jpg": {
    "thumb": 191,
    "view": 1192
  },
  "assets/food-menu/2027/purrfect-popcorn/popcorn.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/rays-kitchen/gyro.jpg": {
    "thumb": 192,
    "view": 720
  },
  "assets/food-menu/2027/rays-kitchen/loaded-fries.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/food-menu/2027/rays-kitchen/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/rays-kitchen/rice-plate.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/food-menu/2027/rays-kitchen/smash-burger.jpg": {
    "thumb": 154,
    "view": 720
  },
  "assets/food-menu/2027/spicy-lao-papaya/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/the-fry-boys/burgers.jpg": {
    "thumb": 192,
    "view": 688
  },
  "assets/food-menu/2027/the-fry-boys/loaded-nachos-cowboy-style.jpg": {
    "thumb": 192,
    "view": 602
  },
  "assets/food-menu/2027/the-fry-boys/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/tri-foods/logo.jpg": {
    "thumb": 192,
    "view": 512
  },
  "assets/food-menu/2027/veneto-authentic-italian-gelato/italian-gelato.jpg": {
    "thumb": 191,
    "view": 896
  },
  "assets/food-menu/2027/veneto-authentic-italian-gelato/logo.jpg": {
    "thumb": 192,
    "view": 955
  },
  "assets/food-menu/2027/yayas-classic-soft-serve/logo.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/food-menu/2027/yayas-classic-soft-serve/root-beer-float.jpg": {
    "thumb": 137,
    "view": 500
  },
  "assets/food-menu/2027/yayas-classic-soft-serve/soft-serve.jpg": {
    "thumb": 128,
    "view": 800
  },
  "assets/home/activities-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/activities-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/amber-lua-wash.jpg": {
    "thumb": 640,
    "view": 1398
  },
  "assets/home/carnival-rides-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/carnival-rides-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/festival-photos/2024-anthem.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2024-blessing-ceremony.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2024-dragon-parade.jpg": {
    "thumb": 640,
    "view": 1500
  },
  "assets/home/festival-photos/2025-duet.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2025-lion-heads.jpg": {
    "thumb": 480,
    "view": 1200
  },
  "assets/home/festival-photos/2026-audience.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-band-parade.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-community-banner.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-crowd-lion.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-crowd-lions.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-lion-greeting.jpg": {
    "thumb": 480,
    "view": 1200
  },
  "assets/home/festival-photos/2026-lion-group.jpg": {
    "thumb": 480,
    "view": 1200
  },
  "assets/home/festival-photos/2026-lions-on-stage.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-marching-band.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-mv-norcal-stage.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/festival-photos/2026-parade-bus.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-parade-car.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-parade-fans.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-parade-flag.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-parade-signs.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-parade-students.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-stage-honors.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-stage-lions.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/festival-photos/2026-stage-performers.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/food-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/food-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/kids-village-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/kids-village-desktop.webp": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/kids-village-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/kids-village-mobile.webp": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/kids/alta-cornhole.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/kids/alta.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/aspire-to-he.jpg": {
    "thumb": 427,
    "view": 683
  },
  "assets/home/kids/balloon-animals.jpg": {
    "thumb": 512,
    "view": 1280
  },
  "assets/home/kids/cornhole.jpg": {
    "thumb": 512,
    "view": 1068
  },
  "assets/home/kids/face-paint-boy.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/face-paint-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/kids/face-paint-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/kids/henna.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-alliance.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-arabesque.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-aspire.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-bookshop.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-hope.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-minilabs.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-rowi.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/lion-storycraft.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/mini-labs.jpg": {
    "thumb": 570,
    "view": 1068
  },
  "assets/home/kids/once-upon.jpg": {
    "thumb": 512,
    "view": 720
  },
  "assets/home/kids/patelco.jpg": {
    "thumb": 512,
    "view": 900
  },
  "assets/home/kids/pinwheels-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/kids/pinwheels-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/kids/snacks-desktop.jpg": {
    "thumb": 640,
    "view": 1024
  },
  "assets/home/kids/snacks-mobile.jpg": {
    "thumb": 512,
    "view": 819
  },
  "assets/home/kids/storycraft.jpg": {
    "thumb": 512,
    "view": 737
  },
  "assets/home/kids/vendor-100-seconds-tower-1.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/kids/vendor-cherished-crafts-and-creations-2.jpg": {
    "thumb": 512,
    "view": 563
  },
  "assets/home/kids/vendor-em-be-books-1.jpg": {
    "thumb": 640,
    "view": 1080
  },
  "assets/home/kids/vendor-jcmstore-1.jpg": {
    "thumb": 463,
    "view": 786
  },
  "assets/home/kids/vendor-jcmstore-2.jpg": {
    "thumb": 360,
    "view": 675
  },
  "assets/home/kids/vendor-jcmstore-3.jpg": {
    "thumb": 480,
    "view": 900
  },
  "assets/home/kids/vendor-pinwheels-family-1.jpg": {
    "thumb": 480,
    "view": 900
  },
  "assets/home/kids/vendor-pop-berry-mer-1.jpg": {
    "thumb": 480,
    "view": 900
  },
  "assets/home/kids/vendor-pop-berry-mer-2.jpg": {
    "thumb": 640,
    "view": 1200
  },
  "assets/home/kids/vendor-pop-berry-mer-3.jpg": {
    "thumb": 640,
    "view": 1200
  },
  "assets/home/kids/vendor-pop-berry-mer-4.jpg": {
    "thumb": 640,
    "view": 832
  },
  "assets/home/kids/vendor-pop-berry-mer-5.jpg": {
    "thumb": 640,
    "view": 1200
  },
  "assets/home/kids/vendor-tengy-stuff-1.jpg": {
    "thumb": 612,
    "view": 918
  },
  "assets/home/kids/vendor-tengy-stuff-2.jpg": {
    "thumb": 504,
    "view": 1138
  },
  "assets/home/kids/vendor-tengy-stuff-3.jpg": {
    "thumb": 640,
    "view": 1200
  },
  "assets/home/kids/vendor-the-velvet-cart-1.jpg": {
    "thumb": 640,
    "view": 1200
  },
  "assets/home/kids/vendor-the-velvet-cart-2.jpg": {
    "thumb": 480,
    "view": 1080
  },
  "assets/home/lineup-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/lineup-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/right-facing-lion-green.webp": {
    "thumb": 640,
    "view": 1087
  },
  "assets/home/right-facing-lion.webp": {
    "thumb": 640,
    "view": 1087
  },
  "assets/home/shop-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/shop-mobile.jpg": {
    "thumb": 512,
    "view": 1080
  },
  "assets/home/star-of-spring-desktop.jpg": {
    "thumb": 640,
    "view": 1600
  },
  "assets/home/star-of-spring-mobile.jpg": {
    "thumb": 512,
    "view": 1280
  },
  "assets/home/teng-fei-desktop.jpg": {
    "thumb": 640,
    "view": 1440
  },
  "assets/hosts/cpalss.png": {
    "display": 240
  },
  "assets/hosts/nvcc.png": {
    "display": 240
  },
  "assets/hosts/vacos.png": {
    "display": 238
  },
  "assets/lion-dance/bloominglotusatucd.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/chungmei.liondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/cohsliondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/dqliondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/eastern_ways.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/florinhighac.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/frhsliondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/gdptkqliondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/honorkungfu_academy.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/jaderabbitld.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/lchsccc.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/mlhs_chinese_club.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/mths_liondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/pgliondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/redlotus-official.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/shsliondance.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/tengfeisacramento.jpg": {
    "thumb": 96
  },
  "assets/lion-dance/thienquang_liondance.jpg": {
    "thumb": 96
  },
  "assets/programming/lion-dance-competition-2027.jpg": {
    "thumb": 384,
    "view": 1080
  },
  "assets/programming/star-of-spring-mini-pageant-2027.jpg": {
    "thumb": 389,
    "view": 1080
  },
  "assets/roster/bao-thien-ngo.jpg": {
    "thumb": 144
  },
  "assets/roster/ellie-king.jpg": {
    "thumb": 192
  },
  "assets/roster/lily-tran.jpg": {
    "thumb": 192
  },
  "assets/roster/thuy-pham.jpg": {
    "thumb": 192
  },
  "assets/season/asm-nguyen-lny-2027.jpg": {
    "thumb": 372,
    "view": 1241
  },
  "assets/season/cache-creek-tet-concert-2026.jpg": {
    "thumb": 480,
    "view": 500
  },
  "assets/season/cache-creek-tet-concert-2027.jpg": {
    "thumb": 384,
    "view": 1280
  },
  "assets/season/creative-space-lny-2027.jpg": {
    "thumb": 480,
    "view": 1600
  },
  "assets/season/isleton-asian-new-year-2026.jpg": {
    "thumb": 480,
    "view": 1024
  },
  "assets/season/locke-cny-2027.jpg": {
    "thumb": 311,
    "view": 1037
  },
  "assets/season/scncca-lny-2027.jpg": {
    "thumb": 360,
    "view": 960
  },
  "assets/season/vietnamese-martyrs-tet-2027.jpg": {
    "thumb": 321,
    "view": 1071
  },
  "assets/vendors-directory/2027/100-seconds-tower.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/anngoo-nails.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/arabesque-conservatory-of-music.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/att.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/bloomii.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/ca-edd.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/caltrans-stormwater.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/cherished-crafts-and-creations.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/em-be-books.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/erulite.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/fidgetme.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/ican-go-to-college.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/kc-trendy.jpg": {
    "thumb": 123
  },
  "assets/vendors-directory/2027/leaffilter.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/lunarstar.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/luxury-boutique-0724.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/marcus-air-conditioning.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/mas-trading.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/mv-norcal.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/patelco.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/photos/100-seconds-tower/1.jpg": {
    "thumb": 192,
    "view": 1600
  },
  "assets/vendors-directory/2027/photos/anngoo-nails/1.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/anngoo-nails/2.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/att/1.jpeg": {
    "thumb": 144,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/bloomii/1.jpg": {
    "thumb": 128,
    "view": 552
  },
  "assets/vendors-directory/2027/photos/cherished-crafts-and-creations/1.jpg": {
    "thumb": 192,
    "view": 1000
  },
  "assets/vendors-directory/2027/photos/cherished-crafts-and-creations/2.jpg": {
    "thumb": 108,
    "view": 563
  },
  "assets/vendors-directory/2027/photos/cherished-crafts-and-creations/3.jpg": {
    "thumb": 108,
    "view": 563
  },
  "assets/vendors-directory/2027/photos/cherished-crafts-and-creations/4.jpg": {
    "thumb": 108,
    "view": 563
  },
  "assets/vendors-directory/2027/photos/em-be-books/1.jpg": {
    "thumb": 192,
    "view": 1080
  },
  "assets/vendors-directory/2027/photos/erulite/1.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/fidgetme/1.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/fidgetme/2.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/fidgetme/3.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/fidgetme/4.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/fidgetme/5.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/vendors-directory/2027/photos/fidgetme/6.jpg": {
    "thumb": 108,
    "view": 675
  },
  "assets/vendors-directory/2027/photos/jcmstore/1.jpg": {
    "thumb": 139,
    "view": 786
  },
  "assets/vendors-directory/2027/photos/jcmstore/2.jpg": {
    "thumb": 108,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/jcmstore/3.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/kc-trendy/1.jpg": {
    "thumb": 108,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/kc-trendy/2.jpg": {
    "thumb": 192,
    "view": 1440
  },
  "assets/vendors-directory/2027/photos/kc-trendy/3.jpg": {
    "thumb": 155,
    "view": 1294
  },
  "assets/vendors-directory/2027/photos/leaffilter/2.jpg": {
    "thumb": 192,
    "view": 632
  },
  "assets/vendors-directory/2027/photos/lunarstar/1.jpg": {
    "thumb": 144,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/lunarstar/2.jpg": {
    "thumb": 108,
    "view": 640
  },
  "assets/vendors-directory/2027/photos/luxury-boutique-0724/1.jpg": {
    "thumb": 108,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/luxury-boutique-0724/2.jpg": {
    "thumb": 108,
    "view": 720
  },
  "assets/vendors-directory/2027/photos/patelco/2.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/patelco/3.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/pinwheels-family/1.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/pop-berry-mer/1.jpg": {
    "thumb": 144,
    "view": 900
  },
  "assets/vendors-directory/2027/photos/pop-berry-mer/2.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/pop-berry-mer/3.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/pop-berry-mer/4.jpeg": {
    "thumb": 192,
    "view": 832
  },
  "assets/vendors-directory/2027/photos/pop-berry-mer/5.jpg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/tengy-stuff/1.jpg": {
    "thumb": 184,
    "view": 918
  },
  "assets/vendors-directory/2027/photos/tengy-stuff/2.jpg": {
    "thumb": 151,
    "view": 1138
  },
  "assets/vendors-directory/2027/photos/tengy-stuff/3.jpg": {
    "thumb": 192,
    "view": 1600
  },
  "assets/vendors-directory/2027/photos/the-velvet-cart/1.jpeg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/the-velvet-cart/2.jpg": {
    "thumb": 144,
    "view": 1080
  },
  "assets/vendors-directory/2027/photos/xuan-lee/1.jpeg": {
    "thumb": 192,
    "view": 800
  },
  "assets/vendors-directory/2027/photos/xuan-lee/2.jpeg": {
    "thumb": 192,
    "view": 1200
  },
  "assets/vendors-directory/2027/photos/xuan-lee/3.jpeg": {
    "thumb": 101,
    "view": 632
  },
  "assets/vendors-directory/2027/tengy-stuff.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/the-creative-space.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/the-velvet-cart.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/tiny-cute-studio.jpg": {
    "thumb": 160
  },
  "assets/vendors-directory/2027/trinketon.jpg": {
    "thumb": 160
  },
  "posters/2012.jpg": {
    "thumb": 518,
    "view": 1035
  },
  "posters/2016.jpg": {
    "thumb": 544,
    "view": 653
  },
  "posters/2017.jpg": {
    "thumb": 547,
    "view": 656
  },
  "posters/2018.jpg": {
    "thumb": 551,
    "view": 1102
  },
  "posters/2019.jpg": {
    "thumb": 548,
    "view": 1095
  },
  "posters/2020.jpg": {
    "thumb": 547,
    "view": 1094
  },
  "posters/2022.jpg": {
    "thumb": 547,
    "view": 1094
  },
  "posters/2023.jpg": {
    "thumb": 518,
    "view": 1035
  },
  "posters/2024.jpg": {
    "thumb": 568,
    "view": 1137
  },
  "posters/2025.jpg": {
    "thumb": 618,
    "view": 1236
  },
  "posters/2026.jpg": {
    "thumb": 518,
    "view": 1035
  },
  "posters/kim-quang-2024.jpg": {
    "thumb": 800,
    "view": 960
  },
  "posters/kim-quang-2025.jpg": {
    "thumb": 800,
    "view": 864
  },
  "posters/maf-2019.jpg": {
    "thumb": 635,
    "view": 909
  },
  "posters/maf-2021.jpg": {
    "thumb": 618,
    "view": 1236
  },
  "posters/maf-2022.jpg": {
    "thumb": 617,
    "view": 1111
  },
  "posters/maf-2023.jpg": {
    "thumb": 800,
    "view": 940
  },
  "posters/maf-2024.jpg": {
    "thumb": 618,
    "view": 1237
  },
  "posters/south-sac-2024.jpg": {
    "thumb": 574,
    "view": 1125
  },
  "posters/vnmp-2018.jpg": {
    "thumb": 618,
    "view": 618
  },
  "posters/vnmp-2024.jpg": {
    "thumb": 624,
    "view": 1248
  },
  "posters/vnmp-2025.jpg": {
    "thumb": 536,
    "view": 858
  },
  "posters/vnmp-2026.jpg": {
    "thumb": 531,
    "view": 1063
  },
  "posters/vnmp-trung-thu-2024.jpg": {
    "thumb": 565,
    "view": 858
  },
  "posters/vnmp-trung-thu-2025.jpg": {
    "thumb": 600,
    "view": 1072
  },
  "sponsors/2025/bon-mua.png": {
    "display": 359
  },
  "sponsors/2025/bullsai.png": {
    "display": 480
  },
  "sponsors/2025/dream-catcher-insurance.png": {
    "display": 480
  },
  "sponsors/2025/dream-real-estate-cathy-le.png": {
    "display": 480
  },
  "sponsors/2025/equity-zone-mortgage.png": {
    "display": 480
  },
  "sponsors/2025/huong-lan-sandwiches.png": {
    "display": 412
  },
  "sponsors/2025/hydro-city.png": {
    "display": 480
  },
  "sponsors/2025/jade-stone-real-estate.png": {
    "display": 414
  },
  "sponsors/2025/kaiser-permanente.png": {
    "display": 480
  },
  "sponsors/2025/kw-commercial-tuan-nguyen.png": {
    "display": 480
  },
  "sponsors/2025/loan-factory-tri-nguyen.png": {
    "display": 480
  },
  "sponsors/2025/mv-norcal.png": {
    "display": 480
  },
  "sponsors/2025/nguyen-chiropractic.png": {
    "display": 480
  },
  "sponsors/2025/nikki-win.png": {
    "display": 480
  },
  "sponsors/2025/paris-banh-mi.png": {
    "display": 480
  },
  "sponsors/2025/peach-and-ivy.png": {
    "display": 480
  },
  "sponsors/2025/planetpos.png": {
    "display": 480
  },
  "sponsors/2025/rc-willey.png": {
    "display": 480
  },
  "sponsors/2025/sergio-robles.png": {
    "display": 359
  },
  "sponsors/2025/station-16.png": {
    "display": 480
  },
  "sponsors/2025/sutter-seniorcare-pace.png": {
    "display": 480
  },
  "sponsors/2025/tido-financial.png": {
    "display": 480
  },
  "sponsors/2026/aabc.png": {
    "display": 480
  },
  "sponsors/2026/american-furniture-gallery.png": {
    "display": 480
  },
  "sponsors/2026/angels-of-sound.png": {
    "display": 480
  },
  "sponsors/2026/anthem.png": {
    "display": 480
  },
  "sponsors/2026/apida-center-sac-state.png": {
    "display": 377
  },
  "sponsors/2026/aros.png": {
    "display": 480
  },
  "sponsors/2026/bobs-club.png": {
    "display": 479
  },
  "sponsors/2026/california-waste-solutions.png": {
    "display": 480
  },
  "sponsors/2026/chasons.png": {
    "display": 396
  },
  "sponsors/2026/city-of-elk-grove.png": {
    "display": 480
  },
  "sponsors/2026/cosumnes-csd.png": {
    "display": 480
  },
  "sponsors/2026/curriculum-vitae.jpg": {
    "display": 480
  },
  "sponsors/2026/darren-suen.png": {
    "display": 365
  },
  "sponsors/2026/duc-huong.png": {
    "display": 480
  },
  "sponsors/2026/dulciland.png": {
    "display": 480
  },
  "sponsors/2026/elevative.png": {
    "display": 480
  },
  "sponsors/2026/fire-wings.png": {
    "display": 480
  },
  "sponsors/2026/golden-1-credit-union.png": {
    "display": 480
  },
  "sponsors/2026/golden-protection-security.png": {
    "display": 415
  },
  "sponsors/2026/heart.png": {
    "display": 480
  },
  "sponsors/2026/hook-and-reel.png": {
    "display": 480
  },
  "sponsors/2026/hydro-city.png": {
    "display": 480
  },
  "sponsors/2026/job-corps.png": {
    "display": 480
  },
  "sponsors/2026/journey-to-the-dumpling.png": {
    "display": 248
  },
  "sponsors/2026/kevin-p-nguyen-team.png": {
    "display": 480
  },
  "sponsors/2026/kp-international-market.png": {
    "display": 480
  },
  "sponsors/2026/lwy-llp.png": {
    "display": 480
  },
  "sponsors/2026/mack-lab-media-group.png": {
    "display": 480
  },
  "sponsors/2026/mamies-administrative-services.png": {
    "display": 480
  },
  "sponsors/2026/messenger-publishing-group.png": {
    "display": 480
  },
  "sponsors/2026/metro-by-tmobile.png": {
    "display": 480
  },
  "sponsors/2026/miracles-in-old-elk-grove.png": {
    "display": 479
  },
  "sponsors/2026/my58.png": {
    "display": 480
  },
  "sponsors/2026/parkwest-casino-lotus.png": {
    "display": 480
  },
  "sponsors/2026/pat-hume.png": {
    "display": 480
  },
  "sponsors/2026/pho-mi-amor.png": {
    "display": 479
  },
  "sponsors/2026/phoong-law.png": {
    "display": 480
  },
  "sponsors/2026/rod-brewer.png": {
    "display": 368
  },
  "sponsors/2026/sf-supermarket.png": {
    "display": 480
  },
  "sponsors/2026/sky-river.png": {
    "display": 480
  },
  "sponsors/2026/smud.png": {
    "display": 480
  },
  "sponsors/2026/thien-ho.png": {
    "display": 480
  },
  "sponsors/2026/totalcare-property-services.png": {
    "display": 368
  },
  "sponsors/2026/uc-davis-health.png": {
    "display": 480
  },
  "sponsors/2026/vaba.png": {
    "display": 480
  },
  "sponsors/2026/verizon.png": {
    "display": 480
  },
  "sponsors/2026/vivian-vu-realtor.png": {
    "display": 480
  },
  "sponsors/2026/xfinity.png": {
    "display": 480
  },
  "sponsors/2027/circle/city-of-elk-grove.png": {
    "display": 480
  },
  "sponsors/2027/circle/cosumnes-csd.png": {
    "display": 480
  },
  "sponsors/2027/circle/curriculum-vitae.png": {
    "display": 480
  },
  "sponsors/2027/circle/darren-suen.png": {
    "display": 480
  },
  "sponsors/2027/circle/golden-1-credit-union.png": {
    "display": 480
  },
  "sponsors/2027/circle/heart.png": {
    "display": 480
  },
  "sponsors/2027/circle/kevin-p-nguyen-team.png": {
    "display": 480
  },
  "sponsors/2027/circle/little-saigon-sactown.png": {
    "display": 480
  },
  "sponsors/2027/circle/lucky-wav.png": {
    "display": 480
  },
  "sponsors/2027/circle/lwy-llp.png": {
    "display": 480
  },
  "sponsors/2027/circle/mv-norcal.png": {
    "display": 480
  },
  "sponsors/2027/circle/pho-mi-amor.png": {
    "display": 480
  },
  "sponsors/2027/circle/sky-river.png": {
    "display": 480
  },
  "sponsors/2027/circle/smud.png": {
    "display": 480
  },
  "sponsors/2027/circle/tido-financial.png": {
    "display": 480
  },
  "sponsors/2027/circle/totalcare-property-services.png": {
    "display": 480
  },
  "sponsors/2027/circle/uc-davis-health.png": {
    "display": 480
  },
  "sponsors/2027/darren-suen.png": {
    "display": 365
  },
  "sponsors/2027/little-saigon-sactown.png": {
    "display": 480
  },
  "sponsors/2027/lucky-wav.jpg": {
    "display": 480
  },
  "sponsors/2027/lwy-vertical.png": {
    "display": 480
  }
};
    /* END IMG META */

  function splitUrl(src) {
    const raw = String(src || "").trim();
    const q = raw.search(/[?#]/);
    if (q === -1) return { path: raw, suffix: "" };
    return { path: raw.slice(0, q), suffix: raw.slice(q) };
  }

  function alreadyDerived(path) {
    return /-(?:thumb|display|view)\.(?:webp|jpe?g|png)$/i.test(path);
  }

  function rewrite(src, kind) {
    const raw = String(src || "").trim();
    if (!raw || /^(https?:|data:|blob:)/i.test(raw)) return raw;
    const { path, suffix } = splitUrl(raw);
    if (!path || alreadyDerived(path)) return raw;
    if (!/\.(jpe?g|png|webp|gif)$/i.test(path)) return raw;
    return path.replace(/\.(jpe?g|png|webp|gif)$/i, `-${kind}.webp`) + suffix;
  }

  function metaKey(src) {
    const { path } = splitUrl(src);
    if (!path) return "";
    try {
      const url = new URL(path, "https://eglny.local/");
      return url.pathname.replace(/^\//, "");
    } catch (_) {
      return path.replace(/^\.\//, "").replace(/^\//, "");
    }
  }

  function metaFor(src) {
    return IMG_META[metaKey(src)] || null;
  }

  function thumbSrc(src) {
    return rewrite(src, "thumb");
  }

  function displaySrc(src) {
    return rewrite(src, "display");
  }

  function viewSrc(src) {
    const raw = String(src || "").trim();
    if (!raw) return raw;
    const meta = metaFor(raw);
    if (meta && meta.view) return rewrite(raw, "view");
    return raw;
  }

  function srcset(src) {
    const meta = metaFor(src);
    if (!meta) return "";
    const parts = [];
    if (meta.thumb) parts.push(`${thumbSrc(src)} ${meta.thumb}w`);
    if (meta.view) parts.push(`${viewSrc(src)} ${meta.view}w`);
    return parts.join(", ");
  }

  document.addEventListener(
    "error",
    (event) => {
      const img = event.target;
      if (!(img instanceof HTMLImageElement)) return;
      const full = img.getAttribute("data-full-src");
      if (!full || img.dataset.fallbackApplied === "1") return;
      img.dataset.fallbackApplied = "1";
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.src = full;
    },
    true,
  );

  window.EglnyImg = { thumbSrc, displaySrc, viewSrc, srcset, metaFor };

  // LSDS lightbox: open on the page's thumb, show the -view file, and load the original only on zoom.
  const setUpLightbox = () =>
    window.LSDS?.configureLightbox?.({
      preview: true,
      viewSrc,
      viewWidth: (src) => metaFor(src)?.view,
      upscale: true,
      autoplay: true,
    });
  setUpLightbox();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setUpLightbox);
})();
