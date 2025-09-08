import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

import { Auth, createUserWithEmailAndPassword } from '@angular/fire/auth';
import { Firestore, doc, setDoc } from '@angular/fire/firestore';

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './cadastro.html',
  styleUrls: ['./cadastro.css']
})
export class Cadastro {

  nome: string = '';
  email: string = '';
  senha: string = '';
  csenha: string = '';

  constructor(
    private router: Router,
    private afAuth: Auth,
    private firestore: Firestore
  ) {}

  async Cadastrar() {
    if (this.nome.trim() === '' || this.email.trim() === '' || this.senha.trim() === '' || this.csenha.trim() === '') {
      alert('Por favor, preencha todos os campos!');
      return;
    }

    if (this.senha !== this.csenha) {
      alert('As senhas não coincidem!');
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(this.afAuth, this.email, this.senha);
      const uid = userCredential.user.uid;

      const userRef = doc(this.firestore, 'users', uid);
      await setDoc(userRef, {
        name: this.nome,
        email: this.email,
        createdAt: new Date()
      });

      alert('Cadastro realizado com sucesso!');
      this.router.navigate(['/login']);

    } catch (error: any) {
      console.error('Erro no cadastro:', error);
      alert('Erro no cadastro: ' + error.message);
    }
  }

  Login() {
    this.router.navigate(['/login']);
  }
}