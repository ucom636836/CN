const sections={
'選單與設定':[
'Press Start|按 START 開始','Add Players|新增玩家','Add human player|加入真人玩家','Add computer player|加入電腦玩家','Game Options|遊戲設定','Begin Game|開始遊戲','Select game|選擇遊戲','Standard Game|標準模式','Short Game|短局模式','Time Limit Game|限時模式','Custom Game|自訂模式','Game type|遊戲類型','Normal game|一般模式','Quick game|快速模式','Timed game|限時模式','Game time|遊戲時間','Start funds|起始資金','Properties dealt at start|開局分配的地產數','Houses per hotel|升級旅館所需的房屋數','Total houses|房屋總數','Maximum turns in jail|最多入獄回合數','Leave jail cost|出獄費用','Mortgage rate|抵押利率','Default options|預設選項','Save game|儲存遊戲','Game Saved|已儲存','No game to load|沒有可讀取的存檔','Do NOT turn off power!|請勿關閉電源','Do NOT remove GAME PAK!|請勿拔出卡匣','Game Status|查看局勢','Roll dice|擲骰','Roll those dice!|請擲骰！','Resign from the game.|退出本局並認輸','Game Over|遊戲結束'],
'地產與交易':[
'Buy|購買','Auction|拍賣','Current bid|目前出價','Bid or pass your turn|請出價或放棄競標','Rent|租金','Rent with hotel|設有旅館時的租金','Cost of houses|每棟房屋造價','Mortgage property|抵押地產','Mortgage value|抵押金額','Mortgaged|已抵押','Mortgage not available|目前無法抵押','Sell to bank|賣給銀行','Sell not available|目前無法出售','Trade/Sell to other player|與其他玩家交易或出售','Choose player to trade with|選擇交易對象','Pick properties to trade for|選擇想換入的地產','Set cash amount to trade for|指定要求對方支付的現金','Add property to trade|加入地產','Add cash to trade|加入現金','Remove property from trade|移除交易中的地產','Offer trade to player|向對方提出交易','You have no property to trade|你沒有可供交易的地產','Player has no property|對方沒有地產',"You can't trade cash for cash|不能只用現金換現金","You can't trade an improved site|已蓋房的地產不能直接交易",'You must sell evenly|同色地產的房屋必須平均出售','You need to own the colour group|必須集齊同色地產','Sell all houses and hotels in the colour group first|請先售出同色地段上所有房屋與旅館','Property is mortgaged|地產已抵押，免付租金','Pay fine to leave jail|繳罰款出獄','You have been declared bankrupt|你已破產'],
'倫敦棋盤 · 28 處地產':[
'Old Kent Road|老肯特路','Whitechapel Road|白教堂路','Kings Cross Station|國王十字車站','The Angel, Islington|伊斯靈頓天使區','Euston Road|尤斯頓路','Pentonville Road|彭頓維爾路','Pall Mall|蓓爾美爾街','Electric Company|電力公司','Whitehall|白廳街','Northumberland Avenue|諾森伯蘭大道','Marylebone Station|馬里波恩車站','Bow Street|弓街','Marlborough Street|馬爾伯勒街','Vine Street|葡萄藤街','Strand|河岸街','Fleet Street|艦隊街','Trafalgar Square|特拉法加廣場','Fenchurch Street Station|芬喬奇街車站','Leicester Square|萊斯特廣場','Coventry Street|考文垂街','Water Works|自來水公司','Piccadilly|皮卡迪利街','Regent Street|攝政街','Oxford Street|牛津街','Bond Street|龐德街','Liverpool Street Station|利物浦街車站','Park Lane|公園巷','Mayfair|梅費爾區'],
'機會與命運 · 移動和出獄':[
'Advance to "GO"|前進至起點','Go to jail|直接入獄，不經起點，不領 £200','Go back to Old Kent Road|退回老肯特路','Get out of jail free|免費出獄卡，可保留至使用時或出售','Advance to Pall Mall|前往蓓爾美爾街','Take a trip to Marylebone Station|前往馬里波恩車站，經過起點領 £200','Go back three spaces|後退三格','Advance to Trafalgar Square|前往特拉法加廣場，經過起點領 £200','Advance to Mayfair|前往梅費爾區'],
'機會與命運 · 收支':[
'Receive interest on 7% preference shares|領取 7% 特別股股息 £25','Annuity matures|年金到期，領 £100','You inherit|繼承遺產 £100','From sale of stock|賣出股票，領 £50','Bank error in your favour|銀行記帳錯誤，領 £200','Beauty contest|選美亞軍，領 £10','It is your birthday|今天是你的生日，向每位玩家收 £10','Income tax refund|退還所得稅 £20','Insurance premium|繳保險費 £50','Pay a £10 fine|繳 £10 罰款或抽一張機會卡','Pay hospital|繳住院費 £100','Doctors fee|繳診療費 £50','Your building loan matures|建築貸款到期，領 £150','Crossword competition|填字比賽獲勝，領 £100','Bank pays you dividend|銀行發放股利 £50','Make general repairs|整修建築，每棟房屋付 £25，每間旅館付 £100','Pay school fees|繳學費 £150','Drunk in charge|酒駕罰款 £20','Street repairs|道路修繕費，每棟房屋付 £40，每間旅館付 £115','Speeding fine|超速罰款 £15'],
'標準玩法摘要':[
'Object of Game|讓其他玩家破產，成為最後一位有償付能力的玩家。限時局則在時間到時比較資產。','Rolling Doubles|兩顆骰子點數相同可再擲一次。連續第三次擲出相同點數時直接入獄。','Buying Property|停在無主地產，可照標價購入。放棄購買時交由銀行拍賣，原先放棄的人也能競標。','Rent|停在對手的地產須按地契付租。未蓋房的同色地產若由一人集齊，基本租金加倍。車站按持有數量計租，公用事業按骰點計租。','Houses|集齊同色地產才能蓋房，整組須平均建設。同色每塊地都有四棟房屋後，可把四棟換成一間旅館。','Selling Property|缺現金時可按造價一半賣回建築，再抵押地產。抵押期間不能收租，解除抵押須支付本金和利息。','Jail|可使用免費出獄卡、繳罰款或嘗試擲出相同點數。第三次仍失敗須繳款，依該次點數移動。只是路過監獄則不受影響。']
}
const guide=document.querySelector('#guide')
guide.innerHTML='<h2>大富翁｜繁中對照</h2><p>歐版 ROM 會自動套用繁體中文。這裡可以查詢英文原文與規則摘要。</p><input type="search" placeholder="搜尋英文或中文，例如 Rent" aria-label="查詢繁中對照"><div></div>'
const search=guide.querySelector('input')
function showTerms(){
 const q=search.value.trim().toLowerCase()
 const list=guide.querySelector('div')
 list.replaceChildren()
 for(const [title,items] of Object.entries(sections)){
  const matches=items.filter(t=>t.toLowerCase().includes(q))
  if(!matches.length)continue
  const d=document.createElement('details')
  d.open=!!q
  const label=document.createElement('summary')
  label.textContent=title
  d.append(label)
  for(const m of matches){
   const row=document.createElement('p')
   const [en,zh]=m.split('|')
   const b=document.createElement('b')
   b.textContent=zh
   row.append(en,document.createElement('br'),b)
   d.append(row)
  }
  list.append(d)
 }
 if(!list.childElementCount)list.textContent='沒有符合的詞條，請縮短關鍵字。'
}
search.oninput=showTerms
showTerms()

