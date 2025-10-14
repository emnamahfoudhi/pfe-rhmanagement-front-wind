import { Component, AfterViewInit, OnDestroy } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NavbarComponent } from "../navbar/navbar.component";
import { FooterComponent } from "../footer/footer.component";

declare var $: any;

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  standalone: true,
  imports: [RouterModule, NavbarComponent, FooterComponent]
})
export class HomeComponent implements AfterViewInit, OnDestroy {
  // Pour le carousel de bannière principal
  currentSlideIndex = 0;
  private carouselInterval: any;
  private readonly intervalTime = 5000;

  // Pour le carousel de présentation
  currentPresentationSlideIndex = 0;
  private presentationInterval: any;
  private readonly presentationIntervalTime = 4000; // 4 secondes

  ngAfterViewInit() {
    // Initialiser le carousel de bannière (si vous en avez un)
    if (typeof $ !== 'undefined') {
      $('.owl-banner').owlCarousel({
        items: 1,
        loop: true,
        nav: true,
        dots: true,
        autoplay: true,
        autoplayTimeout: 5000,
        autoplayHoverPause: true
      });
    }

    // Démarrer le carousel automatique de bannière
    this.startCarousel();

    // Démarrer le carousel automatique de présentation
    this.startPresentationCarousel();
  }

  ngOnDestroy() {
    // Nettoyer les intervalles
    if (this.carouselInterval) {
      clearInterval(this.carouselInterval);
    }
    if (this.presentationInterval) {
      clearInterval(this.presentationInterval);
    }
  }

  // ===== FONCTIONS POUR LE CAROUSEL DE PRÉSENTATION =====

  goToPresentationSlide(index: number): void {
    this.currentPresentationSlideIndex = index;
    this.resetPresentationInterval();
  }

  nextPresentationSlide(): void {
    this.currentPresentationSlideIndex = (this.currentPresentationSlideIndex + 1) % 3;
  }

  prevPresentationSlide(): void {
    this.currentPresentationSlideIndex = (this.currentPresentationSlideIndex - 1 + 3) % 3;
  }

  startPresentationCarousel(): void {
    this.presentationInterval = setInterval(() => {
      this.nextPresentationSlide();
    }, this.presentationIntervalTime);
  }

  resetPresentationInterval(): void {
    if (this.presentationInterval) {
      clearInterval(this.presentationInterval);
    }
    this.startPresentationCarousel();
  }

  // ===== FONCTIONS POUR LE CAROUSEL DE BANNIÈRE (EXISTANT) =====

  goToSlide(index: number): void {
    this.currentSlideIndex = index;
  }

  nextSlide(): void {
    this.currentSlideIndex = (this.currentSlideIndex + 1) % 3;
  }

  prevSlide(): void {
    this.currentSlideIndex = (this.currentSlideIndex - 1 + 3) % 3;
  }

  startCarousel(): void {
    this.carouselInterval = setInterval(() => {
      this.nextSlide();
    }, this.intervalTime);
  }

  pauseCarousel(): void {
    if (this.carouselInterval) {
      clearInterval(this.carouselInterval);
    }
  }
}
