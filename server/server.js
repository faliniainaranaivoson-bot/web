import express from "express";
import session from "express-session";
import { randomUUID } from "node:crypto";

const app = express();
const PORT = 3000;

// Valeurs autorisées pour la validation
const PRIORITES = ["basse", "moyenne", "haute"];

// Middleware pour lire le JSON du corps
app.use(express.json());

// Middleware pour la session
app.use(session({
    secret: "cle-secrete",
    resave: false,
    saveUninitialized: true
}));

// Middleware pour initialiser le tableau
app.use((req, res, next) => {
    if (!req.session.taches) req.session.taches = [];
    next();
});

// --------- GET /api/taches ---------
// Liste des tâches, avec filtre optionnel ?priorite=
app.get("/api/taches", (req, res) => {
    const filtre = req.query.priorite; // undefined si pas fourni
    
    // Si un filtre est fourni mais invalide, erreur 400
    if (filtre && !PRIORITES.includes(filtre)) {
        return res.status(400).json({ erreur: "priorite inconnue" });
    }
    
    // Filtrage conditionnel
    let liste = req.session.taches;
    if (filtre) {
        liste = liste.filter(t => t.priorite === filtre);
    }
    
    // On ne renvoie qu'un résumé (pas tous les champs)
    const resume = liste.map(t => ({
        id: t.id,
        titre: t.titre,
        fait: t.fait
    }));
    
    res.json(resume);
});

// --------- GET /api/taches/:id ---------
// Récupère une tâche complète
app.get("/api/taches/:id", (req, res) => {
    const tache = req.session.taches.find(t => t.id === req.params.id);
    if (!tache) {
        return res.status(404).json({ erreur: "tache introuvable" });
    }
    res.json(tache);
});

// --------- POST /api/taches ---------
// Ajoute une tâche
app.post("/api/taches", (req, res) => {
    const { titre, priorite } = req.body;
    const erreurs = [];
    
    // Validation du titre
    const titreNet = typeof titre === "string" ? titre.trim() : "";
    if (titreNet.length < 1 || titreNet.length > 100) {
        erreurs.push("titre requis (1 à 100 caractères)");
    }
    
    // Validation de la priorité
    if (!PRIORITES.includes(priorite)) {
        erreurs.push("priorite doit être basse, moyenne ou haute");
    }
    
    if (erreurs.length > 0) {
        return res.status(400).json({ erreurs });
    }
    
    // Création de la tâche (id et dateCreation générés par le serveur)
    const nouvelle = {
        id: randomUUID(),
        titre: titreNet,
        priorite,
        fait: false, // toujours false à la création
        dateCreation: new Date().toISOString()
    };
    
    req.session.taches.push(nouvelle);
    res.status(201).json(nouvelle);
});

// --------- PATCH /api/taches/:id/fait ---------
// Change l'état "fait"
app.patch("/api/taches/:id/fait", (req, res) => {
    const { fait } = req.body;
    
    // Validation : fait doit être un booléen
    if (typeof fait !== "boolean") {
        return res.status(400).json({ erreur: "fait doit être un booléen" });
    }
    
    const tache = req.session.taches.find(t => t.id === req.params.id);
    if (!tache) {
        return res.status(404).json({ erreur: "tache introuvable" });
    }
    
    tache.fait = fait;
    res.json(tache);
});

// --------- DELETE /api/taches/:id ---------
app.delete("/api/taches/:id", (req, res) => {
    const index = req.session.taches.findIndex(t => t.id === req.params.id);
    if (index === -1) {
        return res.status(404).json({ erreur: "tache introuvable" });
    }
    
    req.session.taches.splice(index, 1);
    res.status(204).send(); // pas de corps pour un 204
});

// Démarrage du serveur
app.listen(PORT, () => {
    console.log(`Serveur sur http://localhost:${PORT}`);
});


