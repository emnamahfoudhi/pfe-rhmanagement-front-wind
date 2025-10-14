import { Component, AfterViewInit, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NavbarComponent } from "../navbar/navbar.component";
import { FooterComponent } from "../footer/footer.component"; // Ajoutez cette ligne

declare var $: any; // Pour jQuery
@Component({
  selector: 'app-properties',
  standalone: true,
  imports: [RouterModule, NavbarComponent, FooterComponent],
  templateUrl: './properties.component.html',
  styleUrl: './properties.component.css'
})
export class PropertiesComponent implements AfterViewInit , OnInit {

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit() {
    // S'assurer que la page commence au top quand on arrive sans paramètre
    if (!this.route.snapshot.params['id']) {
      window.scrollTo(0, 0);
    }
  }
  ngAfterViewInit() {
    // Initialiser les plugins jQuery
    if (typeof $ !== 'undefined') {
      // Initialiser le carousel
      $('.owl-banner').owlCarousel({
        items: 1,
        loop: true,
        nav: true,
        dots: true,
        autoplay: true,
        autoplayTimeout: 5000,
        autoplayHoverPause: true
      });

      // Initialiser d'autres plugins si nécessaire
    }
  }
}
