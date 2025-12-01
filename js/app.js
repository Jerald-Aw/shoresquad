// Basic interactivity and small performance helpers for ShoreSquad
(function(){
  'use strict';

  // Utility: debounce
  function debounce(fn, wait){
    let t;
    return function(...args){
      clearTimeout(t);
      t = setTimeout(()=>fn.apply(this,args), wait);
    };
  }

  // Minimal sample data + DOM wiring
  const sampleEvents = [
    {id:1, title:'Beach Cleanup — North Cove', date:'Sat, 9 AM', spots:12, lat:34.0195, lng:-118.4912},
    {id:2, title:'Plastic Pickup — South Bay', date:'Sun, 10 AM', spots:8, lat:33.9850, lng:-118.4695}
  ];

  function renderEvents(events){
    const ul = document.getElementById('event-list');
    ul.innerHTML = '';
    events.forEach(ev=>{
      const li = document.createElement('li');
      li.className='event-item';
      const joined = JSON.parse(localStorage.getItem('joined')||'[]');
      const isJoined = joined.includes(String(ev.id));
      const btnText = isJoined ? 'Joined ✓' : 'Join';
      const ariaPressed = isJoined ? 'true' : 'false';
      li.innerHTML = `<strong>${ev.title}</strong><br/><small>${ev.date} • ${ev.spots} spots</small><br/><button class="link-like" data-id="${ev.id}" aria-pressed="${ariaPressed}">${btnText}</button>`;
      ul.appendChild(li);
    });
  }

  // Weather stub — replace with real API later
  function fetchWeatherStub(){
    return new Promise(resolve=>{
      setTimeout(()=>resolve({temp:20, condition:'Breezy, light clouds', icon:'🌤️'}), 600);
    });
  }

  function renderWeather(w){
    const el = document.getElementById('weather');
    el.innerHTML = `<strong>${w.icon} ${w.temp}°C</strong><div>${w.condition}</div>`;
  }

  // Small accessibility/time-saving helpers
  function setYear(){
    const y = new Date().getFullYear();
    document.getElementById('year').textContent = y;
  }

  function createSample(){
    renderEvents(sampleEvents);
  }

  // Event delegation for join buttons
  function onEventListClick(e){
    // Keep compatibility: this may be attached to the event list specifically
    if(e.target.matches('.link-like') && e.target.dataset.id){
      const id = String(e.target.dataset.id);
      persistJoin(id);
      updateJoinButtons(id);
    }
  }

  // Persist join state (id as string)
  function persistJoin(id){
    const joined = JSON.parse(localStorage.getItem('joined')||'[]');
    if(!joined.includes(id)){
      joined.push(id);
      localStorage.setItem('joined', JSON.stringify(joined));
    }
  }

  // Update any .link-like buttons or links on the page/popups
  function updateJoinButtons(id){
    // Update event list buttons
    document.querySelectorAll(`.link-like[data-id=\"${id}\"]`).forEach(btn=>{
      btn.textContent = 'Joined ✓';
      btn.setAttribute('aria-pressed','true');
    });
  }

  // Global click handler to catch join clicks in map popups (which are outside the event list)
  function onGlobalClick(e){
    const el = e.target.closest && e.target.closest('.link-like[data-id]');
    if(el && el.dataset && el.dataset.id){
      const id = String(el.dataset.id);
      e.preventDefault();
      persistJoin(id);
      updateJoinButtons(id);
      // If the clicked element is inside a Leaflet popup, close the popup for clarity
      if(typeof L !== 'undefined'){
        // Try to find a Leaflet popup container ancestor and close the popup via DOM interaction
        const popup = el.closest('.leaflet-popup');
        if(popup){
          // find the map container and close all popups
          const mapContainer = document.getElementById('leaflet-map');
          if(mapContainer && mapContainer._leaflet_map_instance && mapContainer._leaflet_map_instance.closePopup){
            mapContainer._leaflet_map_instance.closePopup();
          }
        }
      }
    }
  }

  // Example: lazy-init map when map is in viewport (performance)
  function initMapWhenVisible(){
    const mapEl = document.getElementById('map');
    if(!('IntersectionObserver' in window)){
      initMap();
      return;
    }
    const io = new IntersectionObserver((entries, obs)=>{
      entries.forEach(ent=>{
        if(ent.isIntersecting){
          initMap();
          obs.disconnect();
        }
      });
    },{rootMargin:'200px'});
    io.observe(mapEl);
  }

  function initMap(){
    const mapEl = document.getElementById('map');
    // clear placeholder
    mapEl.innerHTML = '';
    // create a child div for Leaflet to manage (keeps styles isolated)
    const mapDiv = document.createElement('div');
    mapDiv.id = 'leaflet-map';
    mapEl.appendChild(mapDiv);

    // If Leaflet isn't available yet, show a message and try to load it dynamically
    if(typeof L === 'undefined'){
      mapDiv.innerHTML = '<div style="text-align:center;color:#074b49;padding:1rem">Map library not loaded yet.</div>';
      return;
    }

    // Center map on the first sample event or fallback coordinates
    const center = sampleEvents.length ? [sampleEvents[0].lat, sampleEvents[0].lng] : [34.0, -118.5];
    const map = L.map('leaflet-map', {preferCanvas:true}).setView(center, 12);
    // expose a small reference for popup closing helper
    const mapDivRef = document.getElementById('leaflet-map');
    mapDivRef._leaflet_map_instance = map;

    // OpenStreetMap tiles (no API key) — consider switching to a paid tile provider for production
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // Add markers from sampleEvents where coords exist
    sampleEvents.forEach(ev => {
      if(ev.lat && ev.lng){
        const m = L.marker([ev.lat, ev.lng]).addTo(map);
        m.bindPopup(`<strong>${ev.title}</strong><br/><small>${ev.date} • ${ev.spots} spots</small><br/><a href="#" data-id="${ev.id}" class="link-like">Join</a>`);
      }
    });
  }

  // Wire up UI
  document.addEventListener('DOMContentLoaded',()=>{
    setYear();
    document.getElementById('create-sample').addEventListener('click', createSample);
    document.getElementById('event-list').addEventListener('click', onEventListClick);
    document.getElementById('find-cleanups').addEventListener('click', ()=>{ document.getElementById('map').scrollIntoView({behavior:'smooth'}); });

    // load weather
    fetchWeatherStub().then(renderWeather);

    // lazy-init map
    initMapWhenVisible();

    // Performance tip demo: debounce window resize for heavy recalculations
    window.addEventListener('resize', debounce(()=>{ /* heavy layout job here */ }, 250));
  });

})();
