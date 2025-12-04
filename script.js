const apiKey = "45b0fe2e-32b1-44ca-b220-ed6be05dfb0c"; 
const map = L.map('map').setView([48.7667, 11.4333], 12);

// Karte (OpenStreetMap)
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; OpenStreetMap-Mitwirkende'
}).addTo(map);

document.getElementById("findBtn").addEventListener("click", () => {
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(success, error);
  } else {
    alert("Dein Browser unterstützt keine Standortabfrage.");
  }
});

function success(position) {
  const lat = position.coords.latitude;
  const lng = position.coords.longitude;
  const radius = document.getElementById("radius").value;
  const fuelType = document.getElementById("fuelType").value;

  const url = `https://creativecommons.tankerkoenig.de/json/list.php?lat=${lat}&lng=${lng}&rad=${radius}&sort=price&type=${fuelType}&apikey=${apiKey}`;

  fetch(url)
    .then(res => res.json())
    .then(data => {
      if (data.ok) {
        showStations(data.stations, lat, lng, fuelType);
      } else {
        alert("Fehler beim Laden der Daten!");
      }
    })
    .catch(() => alert("API konnte nicht erreicht werden."));
}

function error() {
  alert("Standort konnte nicht ermittelt werden.");
}

function showStations(stations, lat, lng, fuelType) {
  document.getElementById("stationList").innerHTML = "";

  // alte Marker entfernen
  map.eachLayer(layer => {
    if (layer instanceof L.Marker && !layer._popup?._content?.includes("Dein Standort")) {
      map.removeLayer(layer);
    }
  });

  map.setView([lat, lng], 12);
  L.marker([lat, lng]).addTo(map).bindPopup("📍 Dein Standort");

  // nur Tankstellen mit Preis
  const validStations = stations.filter(s => s.price !== null);
  validStations.sort((a, b) => a.price - b.price);
  const topStations = validStations.slice(0, 6);

  const list = document.getElementById("stationList");

  topStations.forEach(station => {
    const fullAddress = `${station.street} ${station.houseNumber || ""}, ${station.place}`;
    const mapsLink = station.street
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress)}`
      : `https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}`;

    // 📤 SHARE Funktion
    function shareStation() {
      const shareText = `
${station.name} (${station.brand})
Preis: ${station.price.toFixed(3)} €
Kraftstoff: ${fuelType.toUpperCase()}
Adresse: ${fullAddress}
Google Maps: ${mapsLink}
`;

      if (navigator.share) {
        navigator.share({
          title: "Tankstelle teilen",
          text: shareText,
          url: mapsLink
        }).catch(err => console.log("Teilen abgebrochen", err));
      } else {
        alert("Teilen wird von deinem Gerät/Browser nicht unterstützt.");
      }
    }

    // 📋 LISTEN-EINTRAG
    const li = document.createElement("li");
    li.innerHTML = `
      <strong>${station.name}</strong> (${station.brand})<br>
      Kraftstoff: <b>${fuelType.toUpperCase()}</b><br>
      Preis: <b>${station.price.toFixed(3)} €</b><br>
      ${fullAddress}<br>
      <a href="${mapsLink}" target="_blank">🧭 Route öffnen</a><br>
      <button class="shareBtn">📤 Teilen</button>
    `;
    list.appendChild(li);

    // Teilen-Button in Liste
    li.querySelector(".shareBtn").addEventListener("click", shareStation);

    // 🗺️ MAP MARKER
    const marker = L.marker([station.lat, station.lng]).addTo(map);
    marker.bindPopup(`
      <b>${station.name}</b><br>
      ${fuelType.toUpperCase()} – ${station.price.toFixed(3)} €/L<br>
      <a href="${mapsLink}" target="_blank">🧭 Route öffnen</a><br>
      <button id="share-${station.id}">📤 Teilen</button>
    `);

    // Teilen im Popup aktivieren, nachdem Popup angezeigt wurde
    marker.on("popupopen", () => {
      const shareBtn = document.getElementById(`share-${station.id}`);
      if (shareBtn) shareBtn.addEventListener("click", shareStation);
    });
  });

  document.querySelector("#results h2").textContent =
    `Ergebnisse (${fuelType.toUpperCase()})`;
}
