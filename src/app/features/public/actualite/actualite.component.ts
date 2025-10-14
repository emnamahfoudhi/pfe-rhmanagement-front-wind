import { Component, AfterViewInit, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NavbarComponent } from '../navbar/navbar.component';
import { FooterComponent } from '../footer/footer.component';

@Component({
  selector: 'app-actualite',
  standalone: true,
  imports: [NavbarComponent, FooterComponent],
  templateUrl: './actualite.component.html',
  styleUrls: ['./actualite.component.css']
})
export class ActualiteComponent implements AfterViewInit, OnInit {

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit() {
    // S'assurer que la page commence au top quand on arrive sans paramètre
    if (!this.route.snapshot.params['id']) {
      window.scrollTo(0, 0);
    }
  }

  ngAfterViewInit() {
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

    // Récupérer l'id et scroller
    this.route.params.subscribe(params => {
      const id = params['id'];
      if (id) {
        setTimeout(() => {
          const el = document.getElementById(id);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 100); // Petit délai pour s'assurer que le DOM est complètement chargé
      } else {
        // Si aucun ID n'est fourni, scroll vers le haut de la page
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 100);
      }
    });
  }
}
