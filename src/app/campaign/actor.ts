import {Component, input} from '@angular/core';

@Component({
  selector: 'app-actor',
  templateUrl: './actor.html',
  styleUrl: './actor.scss'
})
export class Actor {
  readonly mood = input.required<string>();
  readonly level = input.required<number>();
  readonly name = input.required<string>();
}

@Component({
  selector: 'app-action',
  templateUrl: './action.html',
  styleUrl: './action.scss'
})
export class Action {
  readonly stars = Array.from({length:72}, (_,i) => ({
    x:(i*97)%390, y:(i*i*13+7*i)%155, r:.4+(i%4)*.25
  }));
  readonly mission = input.required<number>();
  readonly beat = input.required<number>();
}

@Component({
  selector: 'app-stage',
  imports: [Actor, Action],
  templateUrl: './stage.html',
  styleUrl: './stage.scss'
})
export class Stage {
  readonly level = input.required<number>();
  readonly direction = [
    ['command', 'shock', 'focus'],
    ['concern', 'focus', 'command'],
    ['focus', 'command', 'concern'],
    ['focus', 'shock', 'command'],
    ['concern', 'focus', 'shock'], ['focus','command','focus'], ['command','shock','command'],
    ['focus','command','concern'], ['focus','command','focus'],
    ['focus','concern','command'], ['concern','focus','command'],
    ['focus','command','concern'],['concern','focus','command'],
    ['shock','focus','command'],['focus','command','concern'],['concern','focus','command']
  ];
  readonly mission = input.required<number>();
  readonly beat = input.required<number>();
  readonly line = input.required<string[]>();
}
