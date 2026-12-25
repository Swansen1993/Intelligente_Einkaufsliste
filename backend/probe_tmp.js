"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const einheiten_auslesen_standardisieren_service_1 = require("./src/einheiten_auslesen_standardisieren/einheiten_auslesen_standardisieren.service");
const kategorisierung_zutat_oder_zubereitung_service_1 = require("./src/kategorisierung_zutat_oder_zubereitung/kategorisierung_zutat_oder_zubereitung.service");
(async () => {
    const kat = new kategorisierung_zutat_oder_zubereitung_service_1.KategorisierungZutatOderZubereitungService();
    kat.onModuleInit();
    const svc = new einheiten_auslesen_standardisieren_service_1.EinheitenAusleseStandaClass(kat);
    const dir = process.env.HOME + '/Desktop/RezepteAlsPDF';
    const dateien = fs.readdirSync(dir).filter(x => x.endsWith('.pdf')).sort();
    let gesamt = 0;
    for (const f of dateien) {
        const res = await svc.analyseundStandardisierung(await svc.extrahierePDFText(fs.readFileSync(path.join(dir, f))));
        gesamt += res.length;
        for (const z of res)
            if (/etwa|etwas/i.test(z.name))
                console.log('FUND ' + f + ' :: ' + z.name);
    }
    console.log('DATEIEN ' + dateien.length + ' | GESAMT ' + gesamt);
})();
//# sourceMappingURL=probe_tmp.js.map