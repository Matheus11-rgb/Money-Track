import { Component, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

import { Firestore, collection, addDoc, query, where, getDocs, deleteDoc, doc, getDoc } from '@angular/fire/firestore';
import { Auth, onAuthStateChanged, signOut, updateEmail, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from '@angular/fire/auth';

import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './home.html',
  styleUrl: './home.css'
})
export class Home implements AfterViewInit {

  @ViewChild('grafico') grafico!: ElementRef;
  chart!: Chart;

  receitaTotal = 0;
  despesaTotal = 0;
  saldo = 0;

  uid: string = '';
  userNome = '';
  userEmail = '';
  novoEmail = ''
  novaSenha = '';
  transacoes: any[] = [];

  isModalOpen = false;
  isModalPerfilOpen = false;

  icone = '';
  tipo: string = 'receita';
  descricao: string = '';
  valor: number | null = null;
  categoria: string = '';

  categorias = [
    'Alimentacao','Transporte', 'Moradia','Lazer','Compras','Contas','Saude','Educacao','Invetimento','Viagens' 
  ]
  categoriaSelecionada: string = 'todos';
  periodoSelecionado: string = 'todos'
  
  
  constructor(private router: Router, private firestore: Firestore, private auth: Auth) {
    onAuthStateChanged(this.auth, (user) => {
      if (user) {
        this.uid = user.uid;
        this.userEmail = user.email ?? 'Sem email';
        this.carregarTransacoes();
      }
    });
  }



  onFiltroMudou(){
    this.filtrarGrafico()
  }

  ngAfterViewInit() {
    this.criarGrafico();
  }

  get corSaldo() {
    return this.saldo >= 0 ? 'positivo' : 'negativo';
  }

  abrirModal() {
    this.isModalOpen = true;
  }

  fecharModal() {
    this.isModalOpen = false;
  }

  AbrirPerfil() {
    this.isModalPerfilOpen = true;
  }

  fecharPerfil() {
    this.isModalPerfilOpen = false;
  }

  logout() {
    signOut(this.auth).then(() => {
      this.router.navigate(['/login']);
    });
  }

  async adicionarTransacao() {
    if (!this.descricao || !this.valor) {
      alert('Preencha todos os campos!');
      return;
    }

    const user = this.auth.currentUser;
    if (!user) {
      alert('Usuário não logado');
      this.router.navigate(['/login']);
      return;
    }

    const transacao = {
      tipo: this.tipo,
      descricao: this.descricao,
      valor: this.valor,
      categoria: this.tipo === 'despesa' ? this.categoria : '',
      icone: this.tipo === 'despesa' ? this.icone: '',
      data: new Date(),
      uid: this.uid
    };

    const docRef = await addDoc(collection(this.firestore, 'transacoes'), transacao);

    this.transacoes.push({ id: docRef.id, ...transacao });

    if (this.tipo === 'receita') {
      this.saldo += this.valor;
      this.receitaTotal += this.valor;
    } else {
      this.saldo -= this.valor;
      this.despesaTotal += this.valor;
    }

    this.atualizarGrafico();
    this.filtrarGrafico()
    // Reset campos
    this.tipo = 'receita';
    this.descricao = '';
    this.valor = null;
    this.categoria = '';
    this.fecharModal();
  }

  async deletarTransacao(transacao: any) {
    try {
      await deleteDoc(doc(this.firestore, 'transacoes', transacao.id));
      this.transacoes = this.transacoes.filter(t => t.id !== transacao.id);

      if (transacao.tipo === 'receita') {
        this.saldo -= transacao.valor;
        this.receitaTotal -= transacao.valor;
      } else {
        this.saldo += transacao.valor;
        this.despesaTotal -= transacao.valor;
      }

      this.atualizarGrafico();
      this.filtrarGrafico()

    } catch (error) {
      console.error('Erro ao deletar:', error);
      alert('Erro ao deletar transação!');
    }
  }

  async carregarTransacoes() {
    const transacoesRef = collection(this.firestore, 'transacoes');
    const q = query(transacoesRef, where('uid', '==', this.uid));
    const querySnapshot = await getDocs(q);

    this.transacoes = [];
    this.saldo = 0;
    this.receitaTotal = 0;
    this.despesaTotal = 0;

    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const id = docSnap.id;
      const transacao = { id, ...data };
      this.transacoes.push(transacao);

      if (data['tipo'] === 'receita') {
        this.saldo += data['valor'];
        this.receitaTotal += data['valor'];
      } else {
        this.saldo -= data['valor'];
        this.despesaTotal += data['valor'];
      }
    });

    this.atualizarGrafico();
    this.filtrarGrafico()
  }

  criarGrafico() {
    if (this.chart) {
      this.chart.destroy();
    }

    this.chart = new Chart(this.grafico.nativeElement, {
      type: 'pie',
      data: {
        labels: ['Receitas', 'Despesas'],
        datasets: [{
          data: [this.receitaTotal, this.despesaTotal],
          backgroundColor: ['#52BFA8', '#ED4C67'],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'left',
            labels: {
              color: 'white',
              padding: 40,
              font: {
                family: 'Bebas Neue',
                size: 20,
                weight: 'bold'
              }
            }
          }
        }
      }
    });
  }

  atualizarGrafico() {
    if (this.chart) {
      this.chart.data.datasets[0].data = [this.receitaTotal, this.despesaTotal];
      this.chart.update();
    }
  }

  obterIcone(categoria: string): string {
  switch (categoria) {
    case 'Alimentacao':
      return 'hamburger.png';
    case 'Transporte':
      return 'car.png';
    case 'Moradia':
      return 'house.png';
    case 'Lazer':
      return 'mirror-ball].png';
    case 'Compras':
      return 'paper-bag.png';
    case 'Contas':
      return 'bill.png';
    case 'Saude':
      return 'medical.png';
    case 'Educacao':
      return 'lifelong.png';
    case 'Investimento':
      return 'dollar.png';
    case 'Viagens':
      return 'airplane.png';
    default:
      return 'default.png'; 
   } }
   
   verificarPeriodo(data: Date): boolean {
  const hoje = new Date();
  const dataTransacao = new Date(data);

  switch (this.periodoSelecionado) {
    case '7Dias':
      const seteDiasAtras = new Date();
      seteDiasAtras.setDate(hoje.getDate() - 7);
      return dataTransacao >= seteDiasAtras;

    case '30Dias':
      const trintaDiasAtras = new Date();
      trintaDiasAtras.setDate(hoje.getDate() - 30);
      return dataTransacao >= trintaDiasAtras;

    case 'Ano':
      return dataTransacao.getFullYear() === hoje.getFullYear();

    case 'todos':
    default:
      return true;
  }
}
   
   filtrarGrafico() {
    const transacoesFiltradas = this.transacoes.filter(t => {
    const dataValida = this.verificarPeriodo(t.data.toDate ? t.data.toDate() : t.data);
    const categoriaValida = this.categoriaSelecionada === 'Todas' || t.categoria === this.categoriaSelecionada;
    return dataValida && categoriaValida;
  });

  const totalReceitas = transacoesFiltradas
    .filter(t => t.tipo === 'receita')
    .reduce((acc, t) => acc + t.valor, 0);

  const totalDespesas = transacoesFiltradas
    .filter(t => t.tipo === 'despesa')
    .reduce((acc, t) => acc + t.valor, 0);

  this.chart.data.datasets[0].data = [totalReceitas, totalDespesas];
  this.chart.update();
}

  async alterarEmail(){
    if(!this.novoEmail){
      alert('Digite seu novo email')
      return
    }
    const user = this.auth.currentUser

    if(user){
      try{
        await updateEmail(user, this.novoEmail)
        alert('Email Atualizado com sucesso')
        this.novoEmail = ''
      } catch (error) {
        console.error(error)
        alert('Erro ao atualizar o email !')
      }
    }
  }
  async alterarSenha(){
    if(!this.novaSenha){
      alert('Digite sua nova senha')
      return
    }
    const user =this.auth.currentUser;

    if(user){
      try{
        await updatePassword(user, this.novaSenha)
        alert('Senha Atualizada com sucesso')
        this.novaSenha = ''
      } catch (error) {
        console.error(error)
        alert('Erro ao atualizar a senha !')
      }
    }
  }
  async buscarNomeUsuario(){
    try{
      const userRef = doc(this.firestore, 'usuarios', this.uid)
      const userSnap = await getDoc(userRef)
      
      if(userSnap.exists()){
        const data = userSnap.data()
        this.userNome = data['nome']
      } else{
        this.userNome = 'Usuario'
      }
    } catch (error){
      console.log('Erro ao buscar o nome', error)
      this.userNome = 'Usuario'
    }
  }
}