
import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { DataService } from '../data.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: false,
})
export class Tab2Page implements OnInit, OnDestroy {

  points: any[] = [];

  searchTerm = '';
  selectedCategory = 'Semua';

  selectedPointKey: string | null = null;

  private queryParamsSubscription?: Subscription;

  constructor(
    private dataService: DataService,
    private router: Router,
    private route: ActivatedRoute,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {

    // Memantau perubahan kategori dari halaman Home
    this.queryParamsSubscription = this.route.queryParamMap.subscribe(params => {

      const category = params.get('category');

      this.selectedCategory = category || 'Semua';

      this.selectedPointKey = null;

      console.log('Kategori aktif:', this.selectedCategory);

      // Memperbarui tampilan secara langsung
      this.cdr.detectChanges();

    });

    this.loadPoints();
  }

  // Memeriksa kategori setiap kali halaman dibuka
  ionViewWillEnter() {

    const category = this.route.snapshot.queryParamMap.get('category');

    this.selectedCategory = category || 'Semua';

    this.loadPoints();

    this.cdr.detectChanges();
  }

  // Membersihkan subscription
  ngOnDestroy() {
    this.queryParamsSubscription?.unsubscribe();
  }

  // Mengambil data StudySpot dari Firebase
  async loadPoints() {
    try {

      const data: any = await this.dataService.getPoints();

      if (data) {
        this.points = Object.keys(data).map(key => ({
          key: key,
          ...data[key]
        }));
      } else {
        this.points = [];
      }

      console.log('Data StudySpot:', this.points);

      // Memperbarui tampilan setelah data diterima
      this.cdr.detectChanges();

    } catch (error) {
      console.error('Gagal mengambil data StudySpot:', error);
    }
  }

  // Filter pencarian dan kategori
  get filteredPoints() {
    return this.points.filter(point => {

      const keyword = this.searchTerm.toLowerCase();

      const matchesSearch =
        (point.name || '').toLowerCase().includes(keyword) ||
        (point.description || '').toLowerCase().includes(keyword);

      const matchesCategory =
        this.selectedCategory === 'Semua' ||
        point.category === this.selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }

  // Menampilkan atau menyembunyikan detail
  toggleDetail(key: string) {
    if (this.selectedPointKey === key) {
      this.selectedPointKey = null;
    } else {
      this.selectedPointKey = key;
    }
  }

  // Mengedit StudySpot
  editPoint(point: any) {
    this.router.navigate(['/tabs/editpoint'], {
      state: {
        key: point.key,
        point: point
      }
    });
  }

  // Menghapus StudySpot
  async deletePoint(point: any) {

    const confirmDelete = confirm(
      `Apakah kamu yakin ingin menghapus ${point.name}?`
    );

    if (confirmDelete) {
      try {

        await this.dataService.deletePoint(point.key);

        this.points = this.points.filter(
          item => item.key !== point.key
        );

        alert('StudySpot berhasil dihapus!');

        this.cdr.detectChanges();

      } catch (error) {
        console.error('Gagal menghapus StudySpot:', error);
        alert('StudySpot gagal dihapus.');
      }
    }
  }
}
