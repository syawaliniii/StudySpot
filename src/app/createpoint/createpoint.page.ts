
import { Component, OnInit, inject } from '@angular/core';
import { NavController, AlertController } from '@ionic/angular';
import { DataService } from '../data.service';
import * as L from 'leaflet';
import { icon, Marker } from 'leaflet';

const iconRetinaUrl = 'assets/images/marker-icon-2x.png';
const iconUrl = 'assets/images/marker-icon.png';
const shadowUrl = 'assets/images/marker-shadow.png';

const iconDefault = icon({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});

Marker.prototype.options.icon = iconDefault;

@Component({
  selector: 'app-createpoint',
  templateUrl: './createpoint.page.html',
  styleUrls: ['./createpoint.page.scss'],
  standalone: false,
})
export class CreatepointPage implements OnInit {

  map!: L.Map;

  name = '';
  coordinates = '';
  description = '';
  category = '';

  // Fasilitas StudySpot
  capacity: number | null = null;
  wifi = '';
  outlet = '';
  noiseLevel = '';

  // Foto StudySpot
  selectedImage: string | null = null;

  private navCtrl = inject(NavController);
  private alertCtrl = inject(AlertController);
  private dataService = inject(DataService);

  constructor() {}

  // Memilih foto StudySpot
  onImageSelected(event: any) {
    const file = event.target.files[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      alert('Silakan pilih file berupa gambar.');
      event.target.value = '';
      return;
    }

    // Batas ukuran foto 2 MB
    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran foto maksimal 2 MB.');
      event.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      this.selectedImage = reader.result as string;
    };

    reader.readAsDataURL(file);
  }

  // Menyimpan StudySpot
  async save() {
    if (this.name.trim() && this.coordinates.trim()) {
      try {
        const pointData = {
          name: this.name.trim(),
          category: this.category,
          coordinates: this.coordinates,
          description: this.description,
          image: this.selectedImage || '',

          // Data fasilitas StudySpot
          capacity: this.capacity,
          wifi: this.wifi,
          outlet: this.outlet,
          noiseLevel: this.noiseLevel,
        };

        await this.dataService.savePoint(pointData);

        this.navCtrl.navigateBack(['/maps']);

      } catch (error: any) {
        const alert = await this.alertCtrl.create({
          header: 'Save Failed',
          message: error.message,
          buttons: ['OK'],
        });

        await alert.present();
      }
    } else {
      const alert = await this.alertCtrl.create({
        header: 'Data Belum Lengkap',
        message: 'Nama tempat dan koordinat wajib diisi.',
        buttons: ['OK'],
      });

      await alert.present();
    }
  }

  ngOnInit() {
    setTimeout(() => {

      // Membuat peta
      this.map = L.map('mapcreate').setView(
        [-7.7956, 110.3695],
        13
      );

      // Koordinat awal otomatis terisi
      this.coordinates = '-7.7956,110.3695';

      // OpenStreetMap
      const osm = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }
      );

      // Esri World Imagery
      const esri = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'ESRI',
        }
      );

      osm.addTo(this.map);

      // Layer control
      const baseMaps = {
        OpenStreetMap: osm,
        'Esri World Imagery': esri,
      };

      L.control.layers(baseMaps).addTo(this.map);

      const tooltip =
        'Drag the marker or click the map<br>to change the coordinates<br>of the location';

      // Marker lokasi
      const marker = L.marker(
        [-7.7956, 110.3695],
        {
          draggable: true,
        }
      );

      marker.addTo(this.map);
      marker.bindPopup(tooltip);
      marker.openPopup();

      // Mengambil koordinat saat marker digeser
      marker.on('dragend', (e) => {

        const latlng = e.target.getLatLng();

        const lat = latlng.lat.toFixed(9);
        const lng = latlng.lng.toFixed(9);

        this.coordinates = lat + ',' + lng;

        console.log(this.coordinates);
      });

      // Mengubah posisi marker saat peta diklik
      this.map.on('click', (e: L.LeafletMouseEvent) => {

        marker.setLatLng(e.latlng);

        const lat = e.latlng.lat.toFixed(9);
        const lng = e.latlng.lng.toFixed(9);

        this.coordinates = lat + ',' + lng;

        console.log(this.coordinates);
      });

    }, 300);
  }
}
