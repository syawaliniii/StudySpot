
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { DataService } from '../data.service';

@Component({
  selector: 'app-maps',
  templateUrl: './maps.page.html',
  styleUrls: ['./maps.page.scss'],
  standalone: false,
})
export class MapsPage implements OnInit {

  map!: L.Map;
  markerLayer!: L.LayerGroup;

  private dataService = inject(DataService);
  private router = inject(Router);

  constructor() {}

  ngOnInit() {
    if (!this.map) {
      setTimeout(() => {

        this.map = L.map('map').setView(
          [-7.7956, 110.3695],
          13
        );

        // OpenStreetMap
        const osm = L.tileLayer(
          'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          {
            attribution: '&copy; OpenStreetMap contributors'
          }
        );

        // Esri World Imagery
        const esri = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          {
            attribution: 'ESRI'
          }
        );

        osm.addTo(this.map);

        const baseMaps = {
          'OpenStreetMap': osm,
          'Esri World Imagery': esri
        };

        L.control.layers(baseMaps).addTo(this.map);

        // Layer khusus marker StudySpot
        this.markerLayer = L.layerGroup().addTo(this.map);

        // Mengatur tombol Edit dan Delete pada popup
        this.map.on('popupopen', (e) => {

          const popupElement = e.popup.getElement();

          if (!popupElement) {
            return;
          }

          // Tombol Delete
          const deleteLink =
            popupElement.querySelector('.delete-link');

          if (deleteLink) {
            deleteLink.addEventListener('click', async (event) => {

              event.preventDefault();

              const key = (event.currentTarget as HTMLElement)
                .dataset['key'];

              if (key) {

                const confirmed = window.confirm(
                  'Apakah kamu yakin ingin menghapus StudySpot ini?'
                );

                if (!confirmed) {
                  return;
                }

                try {
                  await this.deletePoint(key);
                  alert('StudySpot berhasil dihapus!');
                } catch (error) {
                  console.error(
                    'Gagal menghapus StudySpot:',
                    error
                  );

                  alert('StudySpot gagal dihapus.');
                }
              }
            });
          }

          // Tombol Edit
          const editLink =
            popupElement.querySelector('.edit-link');

          if (editLink) {
            editLink.addEventListener('click', (event) => {

              event.preventDefault();

              const key = (event.currentTarget as HTMLElement)
                .dataset['key'];

              if (key) {
                this.router.navigate(
                  ['/tabs/editpoint'],
                  {
                    state: { key: key }
                  }
                );
              }
            });
          }
        });

        // Menampilkan data pertama kali
        this.loadPoints();

      }, 100);
    }
  }

  // Memperbarui marker setiap kali halaman Peta dibuka kembali
  ionViewWillEnter() {
    if (this.map && this.markerLayer) {
      this.loadPoints();
    }
  }

  // Mengambil data StudySpot dari Firebase
  async loadPoints() {
    try {

      // Menghapus marker lama
      this.markerLayer.clearLayers();

      const points: any = await this.dataService.getPoints();

      if (!points) {
        return;
      }

      for (const key in points) {

        if (Object.prototype.hasOwnProperty.call(points, key)) {

          const point = points[key];

          if (!point.coordinates) {
            continue;
          }

          const coordinates = point.coordinates
            .split(',')
            .map((c: string) => parseFloat(c.trim()));

          if (
            coordinates.length !== 2 ||
            coordinates.some((c: number) => !Number.isFinite(c)) ||
            Math.abs(coordinates[0]) > 90 ||
            Math.abs(coordinates[1]) > 180
          ) {
            continue;
          }

          // Membuat marker
          const marker = L.marker(
            coordinates as L.LatLngExpression
          ).addTo(this.markerLayer);

          // Menyiapkan informasi fasilitas
          const capacity =
            point.capacity != null
              ? `${point.capacity} orang`
              : 'Belum diisi';

          const wifi = point.wifi || 'Belum diisi';
          const outlet = point.outlet || 'Belum diisi';
          const noiseLevel = point.noiseLevel || 'Belum diisi';

          // Popup StudySpot
          marker.bindPopup(`
            <div class="point-popup">

              ${
                point.image
                  ? `
                    <img
                      src="${point.image}"
                      alt="Foto StudySpot"
                      style="
                        width: 100%;
                        height: 150px;
                        object-fit: cover;
                        border-radius: 10px;
                        margin-bottom: 10px;
                      "
                    />
                  `
                  : `
                    <div style="
                      width: 100%;
                      height: 100px;
                      background: #f0f0f0;
                      border-radius: 10px;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      margin-bottom: 10px;
                      color: #777;
                    ">
                      Foto belum tersedia
                    </div>
                  `
              }

              <b class="point-popup-title">
                ${point.name || 'StudySpot'}
              </b>

              <div style="
                font-size: 12px;
                margin: 5px 0;
                color: #666;
              ">
                ${point.category || 'Kategori belum tersedia'}
              </div>

              <div class="point-popup-description">
                ${point.description || 'Belum ada deskripsi.'}
              </div>

              <!-- Informasi Fasilitas -->
              <div style="
                margin-top: 12px;
                padding: 10px;
                background: #f3f8f4;
                border-radius: 10px;
              ">

                <b style="
                  display: block;
                  margin-bottom: 8px;
                  color: #174b36;
                ">
                  Fasilitas dan Kenyamanan
                </b>

                <div style="font-size: 12px; margin-bottom: 6px;">
                  Kapasitas: ${capacity}
                </div>

                <div style="font-size: 12px; margin-bottom: 6px;">
                  WiFi: ${wifi}
                </div>

                <div style="font-size: 12px; margin-bottom: 6px;">
                  Stopkontak: ${outlet}
                </div>

                <div style="font-size: 12px;">
                  Kebisingan: ${noiseLevel}
                </div>

              </div>

              <!-- Tombol Edit dan Delete -->
              <div class="point-popup-actions">

                <a
                  href="#"
                  class="popup-action edit-link"
                  data-key="${key}">
                  <ion-icon name="create-outline"></ion-icon>
                  <span>Edit</span>
                </a>

                <a
                  href="#"
                  class="popup-action delete-link"
                  data-key="${key}">
                  <ion-icon name="trash-outline"></ion-icon>
                  <span>Delete</span>
                </a>

              </div>

            </div>
          `);

        }
      }

      console.log('Marker StudySpot berhasil diperbarui.');

    } catch (error) {

      console.error(
        'Gagal mengambil data StudySpot dari Firebase:',
        error
      );

    }
  }

  // Menghapus StudySpot dari Firebase dan peta
  async deletePoint(key: string) {

    await this.dataService.deletePoint(key);

    // Memuat ulang marker setelah penghapusan
    await this.loadPoints();

  }

}
