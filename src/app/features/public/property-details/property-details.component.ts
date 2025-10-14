import { Component, AfterViewInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavbarComponent } from "../navbar/navbar.component";
import { FooterComponent } from "../footer/footer.component";

declare var $: any;

@Component({
  selector: 'app-property-details',
  standalone: true,
  imports: [NavbarComponent, FooterComponent],
  templateUrl: './property-details.component.html',
  styleUrls: ['./property-details.component.css']
})
export class PropertyDetailsComponent implements AfterViewInit {

  constructor(private route: ActivatedRoute) {}

  ngAfterViewInit() {
    if (typeof $ !== 'undefined') {
      $('.owl-banner').owlCarousel({ items: 1, loop: true, nav: true, dots: true,
                                     autoplay: true, autoplayTimeout: 5000, autoplayHoverPause: true });
    }

    // Récupérer l'id et scroller
    this.route.params.subscribe(params => {
      const id = params['id'];
      if (id) {
        setTimeout(() => {
          const el = document.getElementById(id);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 0);
      }
    });
  }
}
