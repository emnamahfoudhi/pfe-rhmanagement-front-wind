import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { PasswordService } from '../../../services/services/password.service';
import { TokenService } from '../../../services/token.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'],
})
export class ResetPasswordComponent implements OnInit {
  resetPasswordForm: FormGroup;
  loading = false;
  submitted = false;
  success = false;
  error = '';
  token: string | null = null;
  tokenValid = false;
  checkingToken = true;

  passwordStrength = {
    score: 0,
    label: '',
    color: '',
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private passwordService: PasswordService,
    private tokenService: TokenService
  ) {
    this.resetPasswordForm = this.fb.group(
      {
        newPassword: [
          '',
          [
            Validators.required,
            Validators.minLength(12),
            Validators.pattern(
              /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{12,}$/
            ),
          ],
        ],
        confirmPassword: ['', Validators.required],
      },
      {
        validators: this.passwordMatchValidator,
      }
    );

    // Écouter les changements du mot de passe pour calculer la force
    this.resetPasswordForm
      .get('newPassword')
      ?.valueChanges.subscribe((value) => {
        this.calculatePasswordStrength(value);
      });
  }

  ngOnInit() {
    // IMPORTANT: Nettoyer le localStorage pour éviter les conflits
    // avec d'autres sessions ouvertes dans d'autres onglets
    this.tokenService.clearStorage();

    // Récupérer le token depuis l'URL
    this.token = this.route.snapshot.queryParamMap.get('token');

    if (!this.token) {
      this.error = 'Token manquant. Veuillez utiliser le lien reçu par email.';
      this.checkingToken = false;
      return;
    }

    // Vérifier la validité du token
    this.validateToken();
  }

  validateToken() {
    if (!this.token) return;

    this.passwordService.validateToken({ token: this.token }).subscribe({
      next: (valid) => {
        this.tokenValid = valid;
        this.checkingToken = false;

        if (!valid) {
          this.error =
            'Ce lien est expiré ou invalide. Veuillez faire une nouvelle demande.';
        }
      },
      error: () => {
        this.checkingToken = false;
        this.tokenValid = false;
        this.error = 'Erreur lors de la vérification du token.';
      },
    });
  }

  passwordMatchValidator(group: FormGroup) {
    const password = group.get('newPassword')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  calculatePasswordStrength(password: string) {
    let score = 0;

    if (!password) {
      this.passwordStrength = { score: 0, label: '', color: '' };
      return;
    }

    // Longueur
    if (password.length >= 12) score += 25;
    if (password.length >= 16) score += 25;

    // Complexité
    if (/[a-z]/.test(password)) score += 12.5;
    if (/[A-Z]/.test(password)) score += 12.5;
    if (/\d/.test(password)) score += 12.5;
    if (/[@$!%*?&#]/.test(password)) score += 12.5;

    // Déterminer le label et la couleur
    if (score < 40) {
      this.passwordStrength = { score, label: 'Faible', color: '#dc3545' };
    } else if (score < 60) {
      this.passwordStrength = { score, label: 'Moyen', color: '#ffc107' };
    } else if (score < 80) {
      this.passwordStrength = { score, label: 'Bon', color: '#17a2b8' };
    } else {
      this.passwordStrength = { score, label: 'Excellent', color: '#28a745' };
    }
  }

  get f() {
    return this.resetPasswordForm.controls;
  }

  onSubmit() {
    this.submitted = true;
    this.error = '';

    if (this.resetPasswordForm.invalid) {
      return;
    }

    this.loading = true;

    const payload = {
      token: this.token!,
      newPassword: this.f['newPassword'].value,
      confirmPassword: this.f['confirmPassword'].value,
    };

    this.passwordService.resetPassword({ body: payload }).subscribe({
      next: (response) => {
        this.loading = false;
        this.success = true;

        // Message de succès sans redirection automatique
        // L'utilisateur devra cliquer sur le bouton "Se connecter"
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

  // Méthodes helper pour validation visuelle du mot de passe
  hasMinLength(): boolean {
    const password = this.f['newPassword']?.value;
    return password && password.length >= 12;
  }

  hasLowercase(): boolean {
    const password = this.f['newPassword']?.value;
    return password && /[a-z]/.test(password);
  }

  hasUppercase(): boolean {
    const password = this.f['newPassword']?.value;
    return password && /[A-Z]/.test(password);
  }

  hasNumber(): boolean {
    const password = this.f['newPassword']?.value;
    return password && /\d/.test(password);
  }

  hasSpecialChar(): boolean {
    const password = this.f['newPassword']?.value;
    return password && /[@$!%*?&#]/.test(password);
  }
}
