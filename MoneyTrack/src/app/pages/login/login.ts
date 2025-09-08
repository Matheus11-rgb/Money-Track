import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';


import { Auth, signInWithEmailAndPassword } from '@angular/fire/auth';
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {

  email: string = '';
  senha: string = '';

  constructor(private router: Router,
    private Auth: Auth
  ){}

  async Login(){
    if(!this.email.trim() || !this.senha.trim()) {
      alert('Preencha todos os campos')
      this.email == '',
      this.senha == '' 
      return
  }
    try {
      const userCredential = await signInWithEmailAndPassword(this.Auth,this.email, this.senha)
      const uid = userCredential.user.uid;

      alert('Logado com sucesso')
    this.router.navigate(['/home'])

    } catch (error: any) {
      console.error('Erro ao logar-se:', error);
      alert('Erro no Login: ' + error.message);
    }
  }

  Cadastro(){
    this.router.navigate(['/cadastro'])
  }
}
