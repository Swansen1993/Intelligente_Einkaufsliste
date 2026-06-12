<script setup lang="ts">

import { ref } from 'vue';
import { useRouter } from 'vue-router';


const hochgeladenePDFs = ref<File[]>([]);
const router = useRouter()


// Programatisches Routing wird eingeführt, dadurch wird das Routing durch den Vue router erst nach einer erfolgreichen Antwort des Backend durchgeführt
async function sendeDatenInsBackend(){
  if (hochgeladenePDFs.value.length === 0){
  alert("Mindestens eine Datei hochladen")
  return;
 }

 const packet = new FormData();
  hochgeladenePDFs.value.forEach((datei) =>
   packet.append("rezepte", datei)
 );

  try{
  const antwort = await fetch('http://localhost:3000/einheiten-auslesen-standardisieren/berechne',{
  method: 'POST',
  body: packet 
  });
 
  if (antwort.ok){
   const einkaufslisteDaten = await antwort.json();
   router.push({name : 'einkaufsliste'});
  console.log("Berechnung erfolgreich", einkaufslisteDaten)
   }
  
  else{
    alert("Fehler beim berechnen der Einkaufliste");
  }
}

 catch(fehler){
 console.error("netzwerkfehler",fehler);
 }
} 



function verarbeitegedropptePdfs (event: DragEvent){
  const dateiListe = event.dataTransfer?.files;
     if (!dateiListe) return;  // Wenn die Dateiliste Leer ist brechen wir ab 

  const einzelneDatei = dateiListe[0]; // Wir entnehmen nur die erste Datei in der Liste 
      if (!einzelneDatei) return       // Nach der Prüfung ist in der variable ganz sicher eine Datei = Datentyp File

      if (einzelneDatei.type !== 'application/pdf'){  // Prüfung ob eine pdf datei abgelegt wurde
        alert("Stop! Es sind nur PDF-Dateien erlaubt!")
        return;
      }

      if (hochgeladenePDFs.value.length>=5){    // Maximum einführen 
        alert("Maximum von 5 PDF's erreicht! Es dürfen keine weiteren Dateien hinzugefügt werden!")
        return;   // Funktion wird abgebrochen, falls versucht wird mehr als 5 Dateien hochzuladen 
      }

     hochgeladenePDFs.value.push(einzelneDatei) // Absoeichern des Files in dem Array. 
}

function loescheDatei (indexZuLoeschen:number) {
  hochgeladenePDFs.value.splice(indexZuLoeschen, 1)
}

</script>

<template>

 <div @dragover.prevent
      @drop.prevent
       class="app">
  

     <p class = "intelligente-einkaufsliste">
      Intelligente Einkaufsliste
    </p>

    <p class ="info-box-motivation">
      Mit nur einem Klick zur fertigen Einkaufsliste. Lade einfach deine Rezepte als PDF-Datei hoch und bestätige mit dem Button berechne Menge. Probier es gleich aus.
    </p>

 <div class="main-content">
  <div class="seitenleiste-pdf">
    <p class="seitenleiste-hinweis">Maximum an 5 PDF-Dateien erlaubt:</p>
    <div>
    <ul class = dateienliste>

      <li v-for= "(datei, index) in hochgeladenePDFs" :key="index" class="PDFDateiSeitenliste">
        <span>{{ datei.name }}</span>
        <button @click="loescheDatei(index)" class="button-loeschen">X</button>
      </li>

     </ul>
    </div>
  </div>

  <div class="dropzone-complete-container">
    <div class ="dropzone-header">
      PDF-Upload: Füge deine Dateien in das untere Feld ein
    </div> 
     <div class="dropzone-area"
           @drop.prevent="verarbeitegedropptePdfs">
      <p>Bitte füge deine Rezepte hier als PDF-Datei ein <br>(Drag and Drop)<br/></p>
    </div>
  </div>
 </div>

  
  <div>
    <button  @click="sendeDatenInsBackend" class="button-berechne-menge">Berechne Menge</button>
  </div>

</div>

  
</template>


<style scoped>

 :global(#app){
  display: block !important;}

  .app{
    height: 100vh;
    width: 100vw;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background-color: bisque;
    box-sizing: border-box;
    padding: 20px;
  }

  .intelligente-einkaufsliste{
  flex-shrink: 0;
  width: fit-content;
  background-color: lightskyblue;
  border: 2px solid black;
  padding: 10px;
  color: black;
  margin-top: 0px;
  margin-left: 25px;
  font-size: x-large;
  font-weight: bold;
 }
 
 .info-box-motivation{
  flex-shrink: 0;
  width: fit-content;
  background-color: lightgrey;
  border: 2px solid black;
  padding: 15px;
  color: black;
  margin-top: 20px;
  margin-left: 25px;
  margin-right: 20px;
  font-size: large;
  font-weight: bold;
 }

 .main-content{
  display: flex;
  flex: 1;
  gap: 40px;
  margin-top: 50px;
  min-height: 0; /* Important for flex-grow to work without overflow */
  }

 .seitenleiste-pdf{
  display: flex;
  flex-direction: column;
  flex: 1;
  background-color: lightgray;
  border: 2px solid black;
  padding: 15px;
  margin-left: 25px;
  color: black;
  font-size: x-large;
  font-weight: bolder;
  overflow-y: auto;
  }

  .PDFDateiSeitenliste{
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 12px;
    margin-bottom: 8px;
    margin-right: 8px;
    padding: 8px;
    border: 3px double black;
    background-color: antiquewhite;
  }

  .button-loeschen{
    font-size: large;
    background-color: red;
    color: black;
    font-weight: 100;
    border: 1px;
    margin-left: 10px;
  }

  .button-loeschen:hover{
    transform: scale(1.3);
  }

  
 .dropzone-complete-container{
  display: flex;
  flex: 3;
  flex-direction: column;
  padding: 15px;
  background-color: lightslategrey;
  border: 2px solid black;
  margin-right: 25px;
  min-height: 0;
  }

 .dropzone-header{
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  border: 3px solid black;
  background-color: azure;
  padding: 10px;
  margin-bottom: 20px;
  color: black;
  font-weight: bold;
  font-size: large;
  }

 .dropzone-area{
  flex: 1;
  display: flex;
  border: 8px double black;
  padding: 15px;
  align-items: center;
  background-color: aliceblue;
  justify-content: center;
  text-align: center;
  color: black;
  font-weight: bold;
  font-size: larger;
  min-height: 0;
  }

  .dropzone-area:hover{
    background-color: azure;
    color: green;
  }

 .button-berechne-menge{
    flex-shrink: 0;
    display: flex;
    border: 2px solid black;
    background-color: red;
    color: black;
    font-weight: 1000;
    font-size: large;
    margin-left: auto;
    padding: 15px;
    margin-bottom: 10px;
    margin-top: 40px;
    margin-right: 25px;
    height: 50px;
    width: fit-content;
  }
  .button-berechne-menge:hover{
    background-color: darkred;
    color:antiquewhite
  }
 
</style>