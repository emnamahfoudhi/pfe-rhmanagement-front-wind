import { Component, AfterViewInit } from '@angular/core';
import { RouterModule } from '@angular/router';

declare var $: any;

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements AfterViewInit {

  ngAfterViewInit() {
    // Initialisation du menu responsive
    if (typeof $ !== 'undefined') {
      $('.menu-trigger').on('click', function() {
        $('.nav').toggleClass('active');
      });
    }
  }

  toggleMenu() {
    // Alternative Angular pour toggle le menu
    const nav = document.querySelector('.nav');
    if (nav) {
      nav.classList.toggle('active');
    }
  }
}
