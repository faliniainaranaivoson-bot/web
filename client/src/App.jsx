import { useEffect, useState } from "react";

const PRIORITES = ["basse", "moyenne", "haute"];

export default function App() {
    // --- ÉTATS ---
    
    // Liste des tâches affichée (résumés)
    const [taches, setTaches] = useState([]);
    
    // Filtre actif ("" = toutes)
    const [filtre, setFiltre] = useState("");
    
    // Tâche complète affichée dans l'encadré de détail
    const [detail, setDetail] = useState(null);
    
    // Champs du formulaire
    const [titre, setTitre] = useState("");
    const [priorite, setPriorite] = useState("basse");
    
    // Erreurs renvoyées par le serveur à l'ajout
    const [erreurs, setErreurs] = useState([]);
    
    // --- FONCTION : charger la liste ---
    async function chargerListe() {
        const url = filtre ? `/api/taches?priorite=${filtre}` : "/api/taches";
        const r = await fetch(url);
        const data = await r.json();
        setTaches(data);
    }
    
    // --- EFFET : charger au démarrage ET à chaque changement de filtre ---
    useEffect(() => {
      // Fonction locale pour satisaire le linter
        (async () => {
            await chargerListe();
        })();
    }, [filtre]); // IMPORTANT : mettre filtre en dépendance
    
    // --- ACTION : ajouter une tâche ---
    async function ajouter(e) {
        e.preventDefault(); // empêche le rechargement de la page
        setErreurs([]);
        
        const r = await fetch("/api/taches", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ titre, priorite })
        });
        
        if (!r.ok) {
            const data = await r.json();
            setErreurs(data.erreurs || [data.erreur]);
            return;
        }
        
        // Réinitialiser le formulaire et recharger la liste
        setTitre("");
        setPriorite("basse");
        chargerListe();
    }
    
    // --- ACTION : basculer l'état "fait" ---
    async function basculerFait(tache) {
        await fetch(`/api/taches/${tache.id}/fait`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fait: !tache.fait })
        });
        chargerListe();
    }
    
    // --- ACTION : supprimer ---
    async function supprimer(id) {
        await fetch(`/api/taches/${id}`, { method: "DELETE" });
        // Si la tâche supprimée est celle affichée en détail, cacher l'encadré
        if (detail && detail.id === id) {
            setDetail(null);
        }
        chargerListe();
    }
    
    // --- ACTION : afficher le détail ---
    async function afficherDetail(id) {
        const r = await fetch(`/api/taches/${id}`);
        if (r.ok) {
            const data = await r.json();
            setDetail(data);
        }
    }
    
    // --- RENDU ---
    return (
        <div style={{ padding: "2rem", maxWidth: 700 }}>
            <h1>Mes tâches</h1>
            
            {/* --- FORMULAIRE D'AJOUT --- */}
            <form onSubmit={ajouter} style={{ marginBottom: "1rem" }}>
                <input
                    type="text"
                    placeholder="Titre"
                    value={titre}
                    onChange={e => setTitre(e.target.value)}
                />
                <select value={priorite} onChange={e => setPriorite(e.target.value)}>
                    {PRIORITES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                <button type="submit">Ajouter</button>
            </form>
            
            {/* --- ERREURS --- */}
            {erreurs.length > 0 && (
                <ul style={{ color: "red" }}>
                    {erreurs.map((e, i) => <li key={i}>{e}</li>)}
                </ul>
            )}
            
            {/* --- FILTRE --- */}
            <div style={{ marginBottom: "1rem" }}>
                <label>Filtre : </label>
                <select value={filtre} onChange={e => setFiltre(e.target.value)}>
                    <option value="">toutes</option>
                    {PRIORITES.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
            </div>
            
            {/* --- LISTE --- */}
            <ul>
                {taches.map(t => (
                    <li key={t.id}>
                        <input
                            type="checkbox"
                            checked={t.fait}
                            onChange={() => basculerFait(t)}
                        />
                        <span
                            onClick={() => afficherDetail(t.id)}
                            style={{
                                cursor: "pointer",
                                textDecoration: t.fait ? "line-through" : "none",
                                marginLeft: "0.5rem"
                            }}
                        >
                            {t.titre}
                        </span>
                        <button onClick={() => supprimer(t.id)} style={{ marginLeft: "1rem" }}>
                            Supprimer
                        </button>
                    </li>
                ))}
            </ul>
            
            {/* --- ENCADRÉ DE DÉTAIL --- */}
            {detail && (
                <div style={{ border: "1px solid #ccc", padding: "1rem", marginTop: "1rem" }}>
                    <h3>Détail</h3>
                    <p><strong>Titre :</strong> {detail.titre}</p>
                    <p><strong>Priorité :</strong> {detail.priorite}</p>
                    <p><strong>Fait :</strong> {detail.fait ? "oui" : "non"}</p>
                    <p><strong>Créée le :</strong> {detail.dateCreation}</p>
                </div>
            )}
        </div>
    );
}


