import { Component , AfterViewInit } from '@angular/core';
import { RouterModule } from '@angular/router';
import { NavbarComponent } from "../navbar/navbar.component";
import { FooterComponent } from "../footer/footer.component";
declare var $: any;

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [RouterModule, NavbarComponent, FooterComponent],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css'
})
export class ContactComponent implements AfterViewInit {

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
