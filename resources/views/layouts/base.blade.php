<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="theme-color" content="#f3f4f6">
    <meta name="description" content="Cari Untung — asisten bisnis untuk warung & UMKM mikro: hitung HPP, tentukan harga jual, simulasi keputusan, dan dapat saran dari AI Mentor.">
    <title>@hasSection('title')@yield('title') · @endif{{ config('app.name') }}</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">

    <script>
        window.CariUntung = @json([
            'llmEnabled' => (bool) config('services.mentor.llm_enabled'),
            'mentorEndpoint' => route('mentor.ask'),
        ]);
    </script>

    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body data-page="@yield('page')" class="@yield('body-class')">
    @yield('body')
</body>
</html>
