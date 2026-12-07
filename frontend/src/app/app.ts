import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly navigation = [
    { label: 'Overview', path: '/dashboard', icon: '◫' },
    { label: 'Stock on hand', path: '/stock', icon: '▦' },
    { label: 'Items', path: '/items', icon: '◇' },
    { label: 'Warehouses', path: '/warehouses', icon: '▤' },
    { label: 'Receipts', path: '/receipts', icon: '↘' },
    { label: 'Issues', path: '/issues', icon: '↗' },
    { label: 'Transfers', path: '/transfers', icon: '⇄' }
  ];
}
