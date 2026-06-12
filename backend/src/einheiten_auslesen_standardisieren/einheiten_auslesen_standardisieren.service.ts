import { Injectable, Logger } from '@nestjs/common';
import { Interface } from 'readline';
const pdfParse = require('pdf-parse'); // Javascript um nur die Funktion zu benutzen und nicht das modul 

interface AnalysiereZutat{   // Interface einführen um festzulegen wie die extrahierten Daten aus den PDFs ausssehen sollen 
 name: string;
 menge_feste_Lebensmittel: number;
 menge_fluessigkeiten: number;
 einheit: 'g' | 'ml'
}

@Injectable()
export class EinheitenASClass {
  private readonly logger = new Logger (EinheitenASClass.name) // Logging der Service Klasse

  async extrahierePDFText(dateiBuffer: Buffer): Promise<string>{
   const pdfDaten = await pdfParse(dateiBuffer);
   return pdfDaten.text;
  }

  async analyseundStandardisierung(nurText: string): Promise <AnalysiereZutat[]>{
    this.logger.log("starte mit der Analyse der Rezepte")

   const ergebnisliste : AnalysiereZutat[] = [];
   const zeilen = nurText.split("\n")

   for(const einzelnezeile of zeilen ){ // String Array durchlaufen 
    if(!einzelnezeile.trim()) continue; // leere Zeilen entfernen 

    const zeileklein = einzelnezeile.toLowerCase();
    
   }
    return ergebnisliste;
  }
  }

