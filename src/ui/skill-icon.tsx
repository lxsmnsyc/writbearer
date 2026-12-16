import { type JSX, Show } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { JOBS, type SpellIcon, isJobKind } from '../content/jobs';
import { isIconName } from './icons';
import { Icon } from './kit';

// A job's own icon for one of its spells, if it has one
function ownIcon(kind: string, spell: string): SpellIcon | undefined {
  return isJobKind(kind) ? JOBS[kind].icons[spell] : undefined;
}

/**
 * A skill's icon: the merc job's own, else the shared one by skill id, else
 * a plain one.
 */
export default function SkillIcon(props: {
  kind: string;
  skill: string;
  class?: string;
}): JSX.Element {
  return (
    <Show
      when={ownIcon(props.kind, props.skill)}
      fallback={
        <Icon name={isIconName(props.skill) ? props.skill : 'points'} class={props.class} />
      }
    >
      {(own) => <Dynamic component={own()} class={props.class ?? 'size-5'} aria-hidden />}
    </Show>
  );
}
