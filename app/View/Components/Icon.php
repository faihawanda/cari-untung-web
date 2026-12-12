<?php

namespace App\View\Components;

use Illuminate\View\Component;
use Illuminate\View\View;

/**
 * <x-icon name="home" class="size-5" />
 *
 * Path SVG diambil dari resources/js/lib/icons.json supaya ikon di Blade
 * dan di JavaScript selalu sama (satu sumber).
 */
class Icon extends Component
{
    private static ?array $icons = null;

    public function __construct(public string $name) {}

    public function paths(): string
    {
        self::$icons ??= json_decode(file_get_contents(resource_path('js/lib/icons.json')), true) ?? [];

        return self::$icons[$this->name] ?? '';
    }

    public function render(): View
    {
        return view('components.icon');
    }
}
