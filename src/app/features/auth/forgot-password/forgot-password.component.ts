import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { PasswordService } from '../../../services/services/password.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss'],
})
export class ForgotPasswordComponent {
  forgotPasswordForm: FormGroup;
  loading = false;
  submitted = false;
  success = false;
  error = '';
  successMessage = '';

  constructor(
    private formBuilder: FormBuilder,
    private passwordService: PasswordService,
    private router: Router
  ) {
    this.forgotPasswordForm = this.formBuilder.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  get f() {
    return this.forgotPasswordForm.controls;
  }

  onSubmit() {
    this.submitted = true;
    this.error = '';
    this.success = false;

    if (this.forgotPasswordForm.invalid) {
      return;
    }

    this.loading = true;

    this.passwordService
      .forgotPassword({ body: { email: this.f['email'].value } })
      .subscribe({
        next: (response) => {
          this.loading = false;
          this.success = true;
          this.successMessage =
            response.message ||
            'Un email de réinitialisation a été envoyé à votre adresse.';

          // Rediriger vers login après 5 secondes
          setTimeout(() => {
            this.router.navigate(['/login']);
          }, 5000);
        },
        error: (error) => {
          this.loading = false;
          this.error =
            error?.error?.message ||
            error?.message ||
            'Une erreur est survenue. Veuillez réessayer.';
        },
      });
  }
}
