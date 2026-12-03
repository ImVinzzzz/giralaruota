/* Frasi di esempio usate se il file JSON scelto non si carica.
   È un modulo JavaScript (non un JSON): così è disponibile anche quando il fetch dei dati fallisce. */
export const FALLBACK_BOARDS = [
  { id:1, topic:"CINEMA ITALIANO",  phrase:"NUOVO CINEMA PARADISO",
    wheel:[
      {label:"200",value:200,type:"score",color:"#C0392B"},{label:"300",value:300,type:"score",color:"#D35400"},
      {label:"500",value:500,type:"score",color:"#B7950B"},{label:"PASSA\nMANO",value:0,type:"passamano",color:"#2471A3"},
      {label:"400",value:400,type:"score",color:"#1E8449"},{label:"600",value:600,type:"score",color:"#117A65"},
      {label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},{label:"250",value:250,type:"score",color:"#7D3C98"},
      {label:"350",value:350,type:"score",color:"#5D6D7E"},{label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},
      {label:"450",value:450,type:"score",color:"#922B21"},{label:"700",value:700,type:"score",color:"#1A5276"}
    ]
  },
  { id:2, topic:"GASTRONOMIA", phrase:"PIZZA E SPAGHETTI",
    wheel:[
      {label:"150",value:150,type:"score",color:"#A93226"},{label:"400",value:400,type:"score",color:"#BA4A00"},
      {label:"PASSA\nMANO",value:0,type:"passamano",color:"#1F618D"},{label:"300",value:300,type:"score",color:"#1E8449"},
      {label:"600",value:600,type:"score",color:"#0E6655"},{label:"200",value:200,type:"score",color:"#6C3483"},
      {label:"800",value:800,type:"score",color:"#154360"},{label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},
      {label:"350",value:350,type:"score",color:"#9A7D0A"},{label:"500",value:500,type:"score",color:"#616A6B"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"250",value:250,type:"score",color:"#1A6DA3"}
    ]
  },
  { id:3, topic:"ARTE E CULTURA", phrase:"LA GIOCONDA DI LEONARDO",
    wheel:[
      {label:"300",value:300,type:"score",color:"#C0392B"},{label:"PASSA\nMANO",value:0,type:"passamano",color:"#2471A3"},
      {label:"450",value:450,type:"score",color:"#CA6F1E"},{label:"200",value:200,type:"score",color:"#B7950B"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"600",value:600,type:"score",color:"#1E8449"},
      {label:"350",value:350,type:"score",color:"#117A65"},{label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},
      {label:"500",value:500,type:"score",color:"#2471A3"},{label:"250",value:250,type:"score",color:"#7D3C98"},
      {label:"700",value:700,type:"score",color:"#424949"},{label:"400",value:400,type:"score",color:"#922B21"}
    ]
  },
  { id:4, topic:"MUSICA ITALIANA", phrase:"LUCIO BATTISTI E MOGOL",
    wheel:[
      {label:"400",value:400,type:"score",color:"#922B21"},{label:"250",value:250,type:"score",color:"#CA6F1E"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"550",value:550,type:"score",color:"#1E8449"},
      {label:"PASSA\nMANO",value:0,type:"passamano",color:"#1F618D"},{label:"300",value:300,type:"score",color:"#6C3483"},
      {label:"700",value:700,type:"score",color:"#2C3E50"},{label:"450",value:450,type:"score",color:"#0E6655"},
      {label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},{label:"200",value:200,type:"score",color:"#A04000"},
      {label:"600",value:600,type:"score",color:"#1A5276"},{label:"350",value:350,type:"score",color:"#7D6608"}
    ]
  },
  { id:5, topic:"SPORT ITALIANO", phrase:"CAMPIONI DEL MONDO",
    wheel:[
      {label:"500",value:500,type:"score",color:"#C0392B"},{label:"300",value:300,type:"score",color:"#A04000"},
      {label:"PASSA\nMANO",value:0,type:"passamano",color:"#1F618D"},{label:"800",value:800,type:"score",color:"#1E8449"},
      {label:"250",value:250,type:"score",color:"#B7950B"},{label:"PERDE\nTUTTO",value:0,type:"perdetutto",color:"#1C2833"},
      {label:"600",value:600,type:"score",color:"#0E6655"},{label:"400",value:400,type:"score",color:"#6C3483"},
      {label:"RADDOPPIA",value:0,type:"raddoppia",color:"#B7950B"},{label:"350",value:350,type:"score",color:"#1A5276"},
      {label:"700",value:700,type:"score",color:"#922B21"},{label:"1000",value:1000,type:"score",color:"#7D6608"}
    ]
  }
];
