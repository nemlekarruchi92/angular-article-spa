import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CurationLanesComponent } from './curation-lane/curation-lane';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet,CurationLanesComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('artical_spa');
}
