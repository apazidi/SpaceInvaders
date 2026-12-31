/* Each colour in a knitting chart is drawn from a few strands of twisted yarn.
   Pre-render stitches and complete motifs. No per-frame texture synthesis. */
const Knit = (() => {
  const rgb = {w:'#fff3d7', c:'#ffe8c3', g:'#ffcb55', h:'#ffdc7f', b:'#29182a',
    u:'#90e6eb', n:'#359bac', t:'#69dec2', v:'#21b694', e:'#086652', f:'#044838',
    r:'#fb5448', d:'#a61e2b', p:'#ff9f9b', a:'#cc8a3b', o:'#fffefa'};
  let seed = 1337;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const make = (width,height) => Object.assign(document.createElement('canvas'),
    {width:Math.ceil(width),height:Math.ceil(height)});
  const shade = (color,m,a=1) => {
    const [r,g,b]=rgb[color].slice(1).match(/../g).map(k=>Math.round(parseInt(k,16)*m));
    return 'rgba('+[r,g,b,a]+')';
  };
  const loops = new Map(), cache = new Map();
  function stitch(c,id) {
    const key = c+id;
    if (loops.has(key)) return loops.get(key);
    const im=make(48,48), ctx=im.getContext('2d');
    ctx.translate(24,24);
    ctx.rotate((rand()-.5)*.11);
    const bright=.97+.085*rand();
    ctx.lineCap='round';
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.translate(5.2*sign,0);
      ctx.rotate(.37*sign);
      ctx.scale(1,1.07);
      const g=ctx.createLinearGradient(-7,-1,7,1);
      for(const [x,m] of [[0,.4],[.09,.68],[.26,1.03],[.43,1.18],[.6,1.02],[.87,.8],[1,.43]])
        g.addColorStop(x,shade(c,m*bright));
      ctx.fillStyle=g;
      ctx.beginPath();ctx.ellipse(0,-.7,6.95,17,0,0,Math.PI*2);ctx.fill();
      for(let i=0;i<46;i++) {
        const x=(rand()-.5)*14,y=(rand()-.5)*30;
        ctx.strokeStyle=shade(c,rand()>.42?1.45:.38,rand()*.45);
        ctx.lineWidth=.38+rand()*.95;
        ctx.beginPath();ctx.moveTo(x,y);
        ctx.quadraticCurveTo(x-1+rand()*4,y-2,x+2+rand()*2,y-4-rand()*6);ctx.stroke();
      }
      ctx.restore();
    }
    loops.set(key,im);return im;
  }
  function chart(rows,repeat=1,repeatY=repeat) {
    const key=repeat+':'+repeatY+':'+rows.join('/');
    if(cache.has(key)) return cache.get(key);
    const cols=Math.max(...rows.map(r=>r.length))*repeat, lines=rows.length*repeatY;
    const px=12;
    const im=make((cols+2)*px,(lines+2)*px),ctx=im.getContext('2d');
    ctx.scale(px,px);
    for(let pass=0;pass<2;pass++)for(let y=0;y<lines;y++){
      const row=rows[Math.floor(y/repeatY)];
      for(let x=0;x<cols;x++){
        const c=row[Math.floor(x/repeat)];
        if(!rgb[c]) continue;
        if(!pass){
          ctx.fillStyle='rgba(37,0,8,.45)';ctx.fillRect(x+1,y+1.18,1.1,1.16);
          ctx.fillStyle=shade(c,.61,.94);ctx.fillRect(x+1,y+1,1.04,1.05);
        } else {
          ctx.drawImage(stitch(c,Math.floor(rand()*7)),x+.49+rand()*.04,y+.49+rand()*.04,2.02,2.06);
        }
      }
    }
    const out={im,cols,lines};
    cache.set(key,out);return out;
  }
  function lay(ctx,pattern,x,y,w,h=w*pattern.lines/pattern.cols) {
    const dw=w/pattern.cols,dh=h/pattern.lines;
    ctx.drawImage(pattern.im,x-w/2-dw,y-h/2-dh,w+2*dw,h+2*dh);
  }
  // Bitmaps are specified row by row, five stitches per row.
  const letters={
    A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
    D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
    G:[15,16,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
    K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],
    N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],
    R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],
    U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],
    X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
    Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[6,10,10,10,10,31,17],
    Ж:[21,21,21,14,21,21,21],З:[30,1,1,14,1,1,30],И:[17,17,19,21,25,17,17],
    Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],П:[31,17,17,17,17,17,17],
    У:[17,17,17,15,1,1,30],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],
    Щ:[21,21,21,21,21,31,1],Ь:[16,16,16,30,17,17,30],Ы:[17,17,17,29,21,21,29],
    Я:[15,17,17,15,5,9,17],Ю:[18,21,21,29,21,21,18],Ё:[10,0,31,16,30,16,31],
    0:[14,17,17,17,17,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],
    3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
    6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
    '/':[1,1,2,4,8,16,16],'!':[4,4,4,4,4,0,4],'+':[0,4,4,31,4,4,0],'-':[0,0,0,31,0,0,0],
    '?':[14,17,1,2,4,0,4],' ':[0,0,0,0,0,0,0]
  };
  for(const [ru,en] of Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X'})) letters[ru]=letters[en];
  function word(ctx,s,x,y,width,height,color='w',rep=1){
    const rows=Array.from({length:7},(_,line)=>[...s].map(k=>
      letters[k][line].toString(2).padStart(5,'0').replaceAll('1',color).replaceAll('0','.')).join('.'));
    lay(ctx,chart(rows,rep),x,y,width,height);
  }
  const symmetric=half=>half.map(row=>row+[...row].reverse().slice(1).join(''));
  const snow=chart(symmetric(['......w','...w..w','.w..w.w','..w..ww','...w..w','.w..w.w','wwwwww.']).concat(
    symmetric(['.w..w.w','...w..w','..w..ww','.w..w.w','...w..w','......w'])));
  const star=chart(['..g..','..h..','ghwhg','..h..','..g..']);
  const diamond=chart(['..w..','.w.w.','w...w','.w.w.','..w..']);
  const heart=chart(['.ww.ww.','wwwwwww','wwwwwww','.wwwww.','..www..','...w...']);
  const gift=chart(['..gg.gg..','.g..g..g.','..ggggg..','wwwgggwww','wwwgggwww','.vvvgvvv.','.vtvgvtv.','.vvvgvvv.','.eeegeee.']);
  const tree=chart([
    '........g........','......ggwgg......','.......ggg.......','.......g.g.......',
    '........t........','.......tvt.......','......ttvvv......','.....wwtvgrt.....',
    '....ttvvvgrvv....','...wwwtvvvevww...','.....vtgwttt.....','....ttvgvvvvt....',
    '...tvrrvvvtvvv...','..wwtrrtwwvggww..','.ttwwvvvvetggvvt.','....vtvvgtvvv....',
    '...ttuvvggvvrt...','..ttuuvevvvrrvt..','.wwvvvevvuvvvvww.','wwwwwwvvuuvwwwwww',
    '..eeeevvvevveee..','......ggagg......','......gagag......','.....ggggggg.....']);
  const moths=[];
  for(let t=0;t<4;t++) {
    const pair=[];
    for(let phase=0;phase<2;phase++){
      let body=[
        ['..g.....','...w....','....w...','.....www','....wwww','...wwbbw','...wwbbw','...wwwww','....wccc','....wwww','....w.w.'],
        ['...ww...','...ww...','....u...','....uuuu','...uuuuu','...uwbbw','...uwbbw','...uuuuu','...wwuuu','....uuuu','....u..u'],
        ['...w....','....g...','....g.gg','.....ggg','....gggg','...gwbbw','...gwbbw','...ggggg','....gggh','....gggg','...gg.g.'],
        ['....g..g','....g.gg','....gggg','....wwww','...ttttt','...twbbw','...twbbw','...ttttt','...wwwtt','....vttt','...tt.t.']
      ][t].slice();
      const wing=(phase?['...','...','...','...','...','..x','.xx','x.x','xx.','x..','...']:
        ['...','...','...','x..','xx.','x.x','x.x','.xx','..x','...','...']);
      for(let i=0;i<body.length;i++)body[i]=wing[i].replaceAll('x','wugt'[t])+body[i].slice(3);
      if(phase) body[10]=['...w.w..','.....u.u','....g..g','....t..t'][t];
      const rows=symmetric(body);
      pair.push(chart(rows));
    }
    moths.push(pair);
  }
  const boss=chart(symmetric([
    '..............w','.............oo','...........rrr.','..........rrrrr','...g.....rddrrr',
    '....g...wwwwwww','.....g..wwwwwww','......g..tttttt','ww.....tttttttt','wuw...ttwwwwttt',
    'wuuww.ttwobbwtt','wuguwtttwbbbwtt','wuugwtttwwwwttt','.wuuwwppttttttt','..wwwwtttttttbb',
    '.wuguw.tttttttt','.wuuw...wwwwwww','..ww....ttttttt','........tt..tt.','.......tt..tt..'
  ]));
  const scarf=chart(['wwrrwwrrw','.rrwwrrww','......rr.','......ww.','......rr.']);
  const snowman=chart([
    '..........ooo..........',
    '.........owwwo.........',
    '..........www..........',
    '........evvvvve........',
    '.......evttvvtve.......',
    '......evvvtwtvvve......',
    '......evtwtttwtve......',
    '.....fffffffffffff.....',
    '.....wwwwwwwwwwwww.....',
    '......uwwwwwwwwwu......',
    '.....uwwwbbwwbbwwu.....',
    '.....uwwwbbwwbbwwu.....',
    '.....uwppwwgggaapp.....',
    '......uwbwwwwwwbu......',
    '.......uwwbbbbwu.......',
    '..a...rrgggrrrgggr..a..',
    'aaa...drrgggrrrggd..aaa',
    '..aa..uwwwwwrrrwwu.aa..',
    '....auwwwwbwgggwwwua...',
    '....uwwwwwwwrrrwwwwu...',
    '....uwwwwwbwgggwwwwu...',
    '....uwwwwwwwrrrwwwwu...',
    '.....uwwwwbwwwwwwwu....',
    '......uwwwwwwwwwwu.....',
    '.......uuuuuuuuuu......'
  ]);
  const bullet=chart(['.o.','.g.','.h.','.g.','gag','.g.']);
  const comet=chart(['.u.u.','..n..','.unu.','uwuwu','.uwu.','..u..']);
  return {chart, lay, word, snow, star, diamond, heart, tree, gift, moths, boss, snowman, scarf, bullet, comet, rgb, make};
})();
