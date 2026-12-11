export const lanes = {
  earth: { title: 'Ana MCU', world: 'Earth-616' },
  fox: { title: 'Fox X-Men', world: 'İlk ve değişen tarih' },
  tva: { title: 'TVA ve zaman dalları', world: 'Multiverse' },
  fantastic: { title: 'Fantastic Four', world: 'Earth-828' },
};

export const chapters = [
  {
    id: 'baslangic',
    title: 'İki dünyanın başlangıcı',
    intro: 'Steve Rogers savaşa katılırken Erik Lehnsherr kendi savaşını yaşamaktadır. Yıllar sonra ikisi de dünyalarının geleceğini değiştirecek bir ekibin parçası olur.',
    lanes: {
      earth: ['eyes-of-wakanda', 'first-avenger', 'agent-carter', 'captain-marvel', 'iron-man', 'iron-man-2', 'incredible-hulk', 'thor', 'avengers'],
      fox: ['first-class', 'origins-wolverine', 'x-men', 'x2', 'last-stand', 'the-wolverine'],
    },
  },
  {
    id: 'ayrilik',
    title: 'Ekipler dağılıyor',
    intro: 'Sokovia, Avengers’ı ikiye böler. Fox dünyasında mutantları bir araya getiren şey, Sentineller’in yarattığı gelecek olur.',
    lanes: {
      earth: ['dark-world', 'iron-man-3', 'winter-soldier', 'guardians-1', 'guardians-2', 'age-of-ultron', 'ant-man', 'civil-war', 'black-widow', 'black-panther', 'homecoming', 'doctor-strange'],
      fox: ['days-of-future-past', 'apocalypse', 'dark-phoenix'],
    },
  },
  {
    id: 'endgame',
    title: 'Thanos ve beş kayıp yıl',
    intro: 'Thanos, evrendeki yaşamın yarısını siler. Avengers geçmişe gider ve New York’ta bir Loki varyantı Avengers’ın elinden kaçar.',
    lanes: {
      earth: ['ragnarok', 'ant-man-wasp', 'infinity-war', 'endgame'],
      tva: ['loki-1', 'loki-2', 'what-if'],
    },
  },
  {
    id: 'blip-sonrasi',
    title: 'Dönüşün ardından',
    intro: 'Wanda Westview’e kapanır, Sam kalkanın sorumluluğunu üstlenir, Peter başka dünyalardaki karşılıklarıyla tanışır. TVA da Wade’in dünyasına müdahale eder.',
    lanes: {
      earth: ['wandavision', 'shang-chi', 'falcon-winter-soldier', 'far-from-home', 'eternals', 'no-way-home', 'multiverse-of-madness', 'hawkeye', 'wakanda-forever', 'ms-marvel', 'love-and-thunder', 'ironheart', 'holiday-special', 'quantumania', 'guardians-3', 'secret-invasion', 'the-marvels', 'agatha'],
      fox: ['deadpool', 'deadpool-2', 'deadpool-wolverine', 'logan'],
    },
  },
  {
    id: 'yeni-ekipler',
    title: 'Yeryüzünde yeni ekipler',
    intro: 'Sam’in kurmaya çalıştığı ekibin karşısına Val’in New Avengers’ı çıkar. Başka bir dünyanın geldiğini haber veren gemiyi de onlar görür.',
    lanes: {
      earth: ['brave-new-world', 'thunderbolts', 'wonder-man', 'brand-new-day', 'visionquest'],
    },
  },
  {
    id: 'esik',
    title: 'Dünyaların karşılaştığı yer',
    intro: 'New Avengers’ın gördüğü işaret bizi Earth-828’e götürür. Jenerik sahnelerinde Strange, Wanda, Steve ve TVA yaklaşan krizi kendi açılarından görür.',
    lanes: {
      fantastic: ['first-steps'],
      earth: ['encore', 'brand-new-day-extended', 'visionquest-stinger', 'doomsday'],
    },
  },
];

export const featured = new Set([
  'first-avenger', 'iron-man', 'avengers', 'first-class', 'days-of-future-past',
  'guardians-1', 'age-of-ultron', 'civil-war', 'endgame', 'infinity-war',
  'loki-1', 'loki-2', 'wandavision', 'no-way-home', 'deadpool-wolverine',
  'wakanda-forever', 'guardians-3', 'the-marvels', 'thunderbolts', 'visionquest',
  'first-steps', 'encore', 'brand-new-day-extended', 'doomsday',
]);
