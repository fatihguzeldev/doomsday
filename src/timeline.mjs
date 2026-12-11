export const lanes = {
  earth: { title: 'Ana evren', world: 'Earth-616' },
  fox: { title: 'Fox X-Men', world: 'İlk ve değişen tarih' },
  tva: { title: 'TVA', world: 'Alternatif zaman çizgileri' },
  fantastic: { title: 'Fantastic Four', world: 'Earth-828' },
};

export const chapters = [
  {
    id: 'baslangic',
    title: 'Başlangıç',
    intro: 'Steve Rogers bir laboratuvardan süper asker olarak çıkıyor. Başka bir dünyada Erik Lehnsherr, demir bir kapıyı ellerini sürmeden büküyor.',
    lanes: {
      earth: ['eyes-of-wakanda', 'first-avenger', 'agent-carter', 'captain-marvel', 'iron-man', 'iron-man-2', 'incredible-hulk', 'thor', 'avengers'],
      fox: ['first-class', 'origins-wolverine', 'x-men', 'x2', 'last-stand', 'the-wolverine'],
    },
  },
  {
    id: 'ayrilik',
    title: 'İç Savaş',
    intro: 'Sokovia’nın enkazı Steve ile Tony’yi karşı karşıya getiriyor. Mutantların dünyasında ise yılların düşmanları aynı gelecekten kaçmaya çalışıyor.',
    lanes: {
      earth: ['dark-world', 'iron-man-3', 'winter-soldier', 'guardians-1', 'guardians-2', 'age-of-ultron', 'ant-man', 'civil-war', 'black-widow', 'black-panther', 'homecoming', 'doctor-strange'],
      fox: ['days-of-future-past', 'apocalypse', 'dark-phoenix'],
    },
  },
  {
    id: 'endgame',
    title: 'Sonsuzluk Savaşı',
    intro: 'Thanos parmaklarını şıklatıyor. Beş yıl sonra Avengers kaybettiklerini geri almak için geçmişe döndüğünde, Tesseract Loki’nin ayaklarının dibine düşüyor.',
    lanes: {
      earth: ['ragnarok', 'ant-man-wasp', 'infinity-war', 'endgame'],
      tva: ['loki-1', 'loki-2', 'what-if'],
    },
  },
  {
    id: 'blip-sonrasi',
    title: 'Çoklu Evren',
    intro: 'Wanda, Vision’la yaşayabileceği bir kasaba yaratıyor. Peter’ın herkese kimliğini unutturma isteğiyse New York’a iki Peter Parker daha getiriyor.',
    lanes: {
      earth: ['wandavision', 'shang-chi', 'falcon-winter-soldier', 'far-from-home', 'eternals', 'no-way-home', 'multiverse-of-madness', 'hawkeye', 'wakanda-forever', 'ms-marvel', 'love-and-thunder', 'ironheart', 'holiday-special', 'quantumania', 'guardians-3', 'secret-invasion', 'the-marvels', 'agatha'],
      fox: ['deadpool', 'deadpool-2', 'deadpool-wolverine', 'logan'],
    },
  },
  {
    id: 'yeni-ekipler',
    title: 'Yeni Avengers',
    intro: 'Sam Wilson yeni bir ekip kurmaya çalışırken Val, kameraların karşısına kendi Avengers ekibini çıkarıyor. Sonra radarda bir gemi beliriyor.',
    lanes: {
      earth: ['brave-new-world', 'thunderbolts', 'wonder-man', 'brand-new-day', 'visionquest'],
    },
  },
  {
    id: 'esik',
    title: 'Doomsday',
    intro: 'Geminin üzerindeki 4 işareti bizi Reed ve Sue’nun dünyasına götürüyor. Burada Doom’u ilk görenlerden biri henüz dört yaşında.',
    lanes: {
      fantastic: ['first-steps'],
      earth: ['encore', 'brand-new-day-extended', 'visionquest-stinger', 'doomsday'],
    },
  },
];

// A shortcut follows one object, decision or character into a later story.
export const threads = {
  'eyes-of-wakanda': ['black-panther', 'Wakanda’nın kayıp baltası Londra’da kimin eline geçiyor?'],
  'first-avenger': ['winter-soldier', 'Trenden düşen Bucky’ye ne oldu?'],
  'incredible-hulk': ['brave-new-world', 'General Ross’un Hulk takıntısı nerede bitiyor?'],
  avengers: ['endgame', 'New York Savaşı’nı bir de 2023’ten gelen ekiple gör.'],
  'first-class': ['days-of-future-past', 'Logan, Xavier ve Magneto’yu neden yeniden bir araya getiriyor?'],
  'iron-man-3': ['shang-chi', 'Sahte Mandarin, Ten Rings’in gerçek lideriyle karşılaşınca ne oluyor?'],
  'guardians-2': ['guardians-3', 'Sovereign’ın altın kozasından kim çıkıyor?'],
  'age-of-ultron': ['wandavision', 'Vision’ın yokluğu Westview’i nasıl değiştiriyor?'],
  'ant-man': ['endgame', 'Scott’ın küçülmesini sağlayan parçacıklar zamanı nasıl aşıyor?'],
  endgame: ['loki-1', 'Tesseract’la kaçan Loki’nin peşinden git.'],
  'loki-2': ['encore', 'TVA’nın ekranında hangi dünyalar çarpışıyor?'],
  wandavision: ['multiverse-of-madness', 'Wanda, çocuklarını hangi dünyada buluyor?'],
  eternals: ['brave-new-world', 'Tiamut’un kalıntısı neden iki ülkeyi karşı karşıya getiriyor?'],
  'no-way-home': ['brand-new-day', 'Herkes Peter’ı unuttuktan dört yıl sonra ne değişti?'],
  hawkeye: ['the-marvels', 'Kate Bishop’a kim yeni bir ekip kurmayı teklif ediyor?'],
  'deadpool-wolverine': ['encore', 'TVA, Wade’in dünyasında bu kez ne görüyor?'],
  thunderbolts: ['first-steps', 'Gemideki 4 amblemini izle. Earth-828’e geç.'],
  visionquest: ['visionquest-stinger', 'Jenerikten sonra Wundagore’a dön.'],
};
