// Fixed fictional visitors. These IDs never belong to the java-sparrow roster.
// Only story/choice IDs and scene labels are defined here; B owns character responses.
const freezeRows=rows=>Object.freeze(rows.map(row=>Object.freeze(row)));
export const GUEST_BIRDS=Object.freeze({
  awa:Object.freeze({id:'awa',name:'あわ',speciesId:'society-finch',sex:'female'}),
  kibi:Object.freeze({id:'kibi',name:'きび',speciesId:'society-finch',sex:'male'}),
  'edo-cockatiel':Object.freeze({id:'edo-cockatiel',name:'エド',speciesId:'cockatiel',sex:'male'})
});
export const GUEST_HOMES=Object.freeze({
  finches:Object.freeze({id:'finches',gardenId:'komugi',spot:'こむぎの庭',
    hostIds:Object.freeze(['kibi','awa']),title:'きびと あわのおうち',
    cues:freezeRows([
      {id:'little-song',speakerId:'kibi',label:'きびの 小さな歌',playId:'song-echo'},
      {id:'swaying-stalks',speakerId:'awa',label:'あわと 穂のゆれ',playId:'stalk-observation'}
    ]),plays:freezeRows([
      {id:'song-echo',speakerId:'kibi',label:'小さな歌',together:'歌の あいずを かえす',watch:'そばで 歌を きく'},
      {id:'stalk-observation',speakerId:'awa',label:'穂の ゆれ',together:'ゆれの かたちを さがす',watch:'いっしょに ゆれを ながめる'}
    ])}),
  cockatiel:Object.freeze({id:'cockatiel',gardenId:'kazaguruma',spot:'かざぐるまの丘',
    hostIds:Object.freeze(['edo-cockatiel']),title:'エドのおうち',
    cues:freezeRows([
      {id:'whistle',speakerId:'edo-cockatiel',label:'エドの 口ぶえ',playId:'whistle-echo'},
      {id:'windmill',speakerId:'edo-cockatiel',label:'冠羽と 風車',playId:'windmill-observation'}
    ]),plays:freezeRows([
      {id:'whistle-echo',speakerId:'edo-cockatiel',label:'口ぶえ',together:'音の あいずを まねる',watch:'そばで 口ぶえを きく'},
      {id:'windmill-observation',speakerId:'edo-cockatiel',label:'風車',together:'風車を いっしょに みる',watch:'ゆっくり 風車を ながめる'}
    ])})
});
export const GUEST_HOUSE_KEYS=Object.freeze(Object.keys(GUEST_HOMES));
export const GUEST_GARDEN_CHOICES=freezeRows([
  {id:'chat',label:'おはなしする'},{id:'watch',label:'そばで ながめる'},{id:'play',label:'いっしょに あそぶ'}
]);
export const GUEST_HOME_CHOICES=Object.freeze(['together','watch']);
export const guestHome=key=>typeof key==='string'&&Object.hasOwn(GUEST_HOMES,key)?GUEST_HOMES[key]:null;
