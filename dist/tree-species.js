export const trees={
 watch:{name:'守望之树',rank:0,fruit:'金币',color:0x88c94f,accent:0xffcb42,symbol:'✦',info:'按通关表现每秒存入金币。'},
 bean:{name:'云豆藤树',rank:1,fruit:'魔豆',color:0x35b69a,accent:0xaff95e,symbol:'❧',info:'魔豆存进黄金宝库，可以用来前往藏宝岛。'},
 rainbow:{name:'星彩樱树',rank:2,fruit:'星彩币',color:0xf07ca7,accent:0xffda7b,symbol:'★',info:'星彩币可以在抽奖箱店使用。'},
 skill:{name:'灵光之树',rank:3,fruit:'技能',color:0x48abdc,accent:0xa4fcff,symbol:'◎',info:'收获区域扫描和热成像两种技能次数。普通关先消耗关内补给，用完后再消耗树上收获的次数。'},
 weapon:{name:'剑锋赤枫',rank:4,fruit:'武器',color:0xe86839,accent:0xffcd69,symbol:'⚔',info:'每棵随机结出藤蔓枪、蓄力枪、火箭弹或双星门炮中的一种，收获后直接进入武器库。'},
 forge:{name:'星铸晶树',rank:5,fruit:'星铸币',color:0x9574db,accent:0xcac1ff,symbol:'◆',info:'星铸币存进钱包，可在编辑商店调整关卡补给。'},
 ingot:{name:'金元宝树',rank:6,fruit:'金元宝',color:0xf1ae37,accent:0xffdd4c,symbol:'元',info:'金元宝直接存进原来的钱包。'}
};
export const speciesOf=id=>trees[Object.hasOwn(trees,id)?id:'watch'];
export const fruitRounds=5;
export const weapons={vine:'藤蔓枪',charge:'蓄力枪',rocket:'火箭弹',stargate:'双星门炮'};
export function yieldSize(id,n,quality){
 const tier=Math.floor((n-1)/3)+(quality>=.8?1:0);
 return {bean:n+tier,rainbow:50*(n+tier),skill:1+tier,weapon:1+Math.floor(tier/2),forge:30*(n+tier),ingot:1+Math.floor(tier/2)}[id];
}
export const isFruit=t=>!!speciesOf(t.species).rank;
export const fruitName=t=>t.species==='weapon'?weapons[t.gun]:t.species==='skill'?'扫描和热成像':speciesOf(t.species).fruit;
export function rewardText(t,amount){
 const n=amount.toLocaleString('zh-CN');
 if(!isFruit(t))return n+' 金币';
 if(t.species==='skill')return '扫描和热成像各 '+n+' 次';
 return fruitName(t)+' × '+n;
}
